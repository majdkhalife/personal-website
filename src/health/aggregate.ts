// Turns RawHealth into daily and weekly numbers for the dashboard.
// Day boundaries follow the time zone the viewer picks.
import type { RawHealth, Sport, Workout } from "./types";

export interface Day {
  date: string; // YYYY-MM-DD
  rhr?: number;
  hrv?: number;
  vo2?: number;
  sleep?: { core: number; deep: number; rem: number }; // minutes, night that ended on this date
  runKm: number;
  runs: number;
  lifts: number;
  runLoad: number;
  otherLoad: number;
}

export interface Session extends Workout {
  date: string;
  load: number;
}

export interface Model {
  days: Day[]; // contiguous, oldest first, ending on `asOf`
  byDate: Map<string, Day>;
  sessions: Session[];
  asOf: string;
  restHr: number;
  maxHr: number;
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
export function dayKey(t: number, tz: string): string {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
    fmtCache.set(tz, f);
  }
  return f.format(t);
}

export const addDays = (date: string, n: number): string => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(date + "T00:00:00Z").getUTCDay(); // 0 = Sunday

const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const quantile = (xs: number[], q: number) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/**
 * Banister TRIMP: minutes x heart-rate reserve, weighted exponentially so hard
 * minutes count for more. Sessions without heart rate get a flat estimate.
 */
export function trimp(w: Workout, restHr: number, maxHr: number): number {
  if (w.avgHr && maxHr > restHr) {
    const r = Math.min(1, Math.max(0, (w.avgHr - restHr) / (maxHr - restHr)));
    return w.dur * r * 0.64 * Math.exp(1.92 * r);
  }
  const perMin: Record<Sport, number> = { run: 1.2, ride: 0.9, swim: 0.9, walk: 0.3, strength: 0.4, other: 0.7 };
  return w.dur * perMin[w.sport];
}

export function buildModel(raw: RawHealth, tz: string): Model | null {
  const stamps = [
    raw.rhr.at(-1)?.[0],
    raw.hrv.at(-1)?.[0],
    raw.sleep.at(-1)?.[1],
    raw.workouts.at(-1)?.t,
  ].filter((x): x is number => typeof x === "number");
  if (!stamps.length) return null;
  const asOf = dayKey(Math.max(...stamps), tz);
  const start = addDays(asOf, -400); // keep a bit over a year

  const byDate = new Map<string, Day>();
  const days: Day[] = [];
  for (let d = start; d <= asOf; d = addDays(d, 1)) {
    const day: Day = { date: d, runKm: 0, runs: 0, lifts: 0, runLoad: 0, otherLoad: 0 };
    byDate.set(d, day);
    days.push(day);
  }

  const daily = (pts: [number, number][], set: (day: Day, v: number) => void, agg: "mean" | "last") => {
    const groups = new Map<string, number[]>();
    for (const [t, v] of pts) {
      const k = dayKey(t, tz);
      if (k < start) continue;
      const g = groups.get(k);
      if (g) g.push(v);
      else groups.set(k, [v]);
    }
    groups.forEach((vs, k) => {
      const day = byDate.get(k);
      if (day) set(day, agg === "mean" ? mean(vs) : vs[vs.length - 1]);
    });
  };
  daily(raw.rhr, (d, v) => (d.rhr = v), "mean");
  daily(raw.hrv, (d, v) => (d.hrv = v), "mean");
  daily(raw.vo2, (d, v) => (d.vo2 = v), "last");

  for (const [s, e, stage] of raw.sleep) {
    const k = dayKey(e, tz);
    const day = byDate.get(k);
    if (!day) continue;
    day.sleep ??= { core: 0, deep: 0, rem: 0 };
    const min = (e - s) / 60000;
    if (stage === 1) day.sleep.deep += min;
    else if (stage === 2) day.sleep.rem += min;
    else day.sleep.core += min;
  }

  const recentRhr = raw.rhr.filter(([t]) => dayKey(t, tz) >= addDays(asOf, -120)).map(([, v]) => v);
  const restHr = median(recentRhr.length ? recentRhr : raw.rhr.map(([, v]) => v)) || 60;
  const hrMaxes = raw.workouts.filter((w) => w.maxHr && dayKey(w.t, tz) >= addDays(asOf, -730)).map((w) => w.maxHr!);
  const maxHr = Math.max(quantile(hrMaxes, 0.98) || 0, restHr + 60, 170);

  const sessions: Session[] = [];
  for (const w of raw.workouts) {
    const date = dayKey(w.t, tz);
    const day = byDate.get(date);
    if (!day) continue;
    const load = trimp(w, restHr, maxHr);
    sessions.push({ ...w, date, load });
    if (w.sport === "run") {
      day.runs++;
      day.runKm += w.km ?? 0;
      day.runLoad += load;
    } else {
      if (w.sport === "strength") day.lifts++;
      if (w.sport !== "walk") day.otherLoad += load;
    }
  }

  return { days, byDate, sessions, asOf, restHr, maxHr };
}

/** Days from `from` to `to` inclusive. */
export function range(m: Model, from: string, to = m.asOf): Day[] {
  return m.days.filter((d) => d.date >= from && d.date <= to);
}

export interface Week {
  start: string; // the Sunday
  runKm: number;
  runs: number;
  lifts: number;
  runLoad: number;
  otherLoad: number;
}

/** The last `n` weeks (Sunday to Saturday), oldest first. */
export function weeks(m: Model, n: number): Week[] {
  const lastSunday = addDays(m.asOf, -weekday(m.asOf));
  const out: Week[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(lastSunday, -7 * i);
    const ds = range(m, start, addDays(start, 6));
    out.push({
      start,
      runKm: ds.reduce((a, d) => a + d.runKm, 0),
      runs: ds.reduce((a, d) => a + d.runs, 0),
      lifts: ds.reduce((a, d) => a + d.lifts, 0),
      runLoad: ds.reduce((a, d) => a + d.runLoad, 0),
      otherLoad: ds.reduce((a, d) => a + d.otherLoad, 0),
    });
  }
  return out;
}

export const sleepTotal = (d: Day) => (d.sleep ? d.sleep.core + d.sleep.deep + d.sleep.rem : undefined);

const avgOf = (ds: Day[], pick: (d: Day) => number | undefined) =>
  mean(ds.map(pick).filter((v): v is number => typeof v === "number"));

export interface Summary {
  rhr: { now: number; base: number };
  hrv: { now: number; base: number };
  sleep: { now: number; base: number };
  runKm7: number;
  runs7: number;
  lifts7: number;
  vo2?: { value: number; date: string };
  loadRatio: number;
}

/** Last 7 days against the 28 days before them. */
export function summarize(m: Model): Summary {
  const last7 = range(m, addDays(m.asOf, -6));
  const base = range(m, addDays(m.asOf, -34), addDays(m.asOf, -7));
  const acute = last7.reduce((a, d) => a + d.runLoad + d.otherLoad, 0);
  const chronic28 = range(m, addDays(m.asOf, -27)).reduce((a, d) => a + d.runLoad + d.otherLoad, 0);
  const vo2Day = [...m.days].reverse().find((d) => d.vo2 !== undefined);
  return {
    rhr: { now: avgOf(last7, (d) => d.rhr), base: avgOf(base, (d) => d.rhr) },
    hrv: { now: avgOf(last7, (d) => d.hrv), base: avgOf(base, (d) => d.hrv) },
    sleep: { now: avgOf(last7, sleepTotal), base: avgOf(base, sleepTotal) },
    runKm7: last7.reduce((a, d) => a + d.runKm, 0),
    runs7: last7.reduce((a, d) => a + d.runs, 0),
    lifts7: last7.reduce((a, d) => a + d.lifts, 0),
    vo2: vo2Day ? { value: vo2Day.vo2!, date: vo2Day.date } : undefined,
    loadRatio: chronic28 > 0 ? acute / (chronic28 / 4) : NaN,
  };
}

/** Trailing 7-day mean of a daily metric (needs at least 3 values in the window). */
export function rolling(ds: Day[], all: Model, pick: (d: Day) => number | undefined): (number | undefined)[] {
  return ds.map((d) => {
    const win = range(all, addDays(d.date, -6), d.date)
      .map(pick)
      .filter((v): v is number => typeof v === "number");
    return win.length >= 3 ? mean(win) : undefined;
  });
}
