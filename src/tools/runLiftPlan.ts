// Pure planning logic for the Run + Lift Planner, kept apart from the UI so
// it can be tested on its own. The week is treated as circular, because
// Saturday's session is followed by next week's Sunday.

export const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Kind = "long" | "intervals" | "threshold" | "easy" | "upper" | "lower" | "easy+upper" | "rest" | "busy";

export interface PlanInput {
  longDay: number;
  intervals: boolean;
  threshold: boolean;
  easyRuns: number;
  upper: number;
  lower: number;
  busy: number[];
}

export interface PlannedDay {
  kind: Kind;
  why: string;
}

export interface Plan {
  days: PlannedDay[];
  warnings: string[];
}

const dist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 7;
  return Math.min(d, 7 - d);
};
const next = (d: number) => (d + 1) % 7;
const prev = (d: number) => (d + 6) % 7;
/** Days after `from`, going forward through the week: used to break ties. */
const after = (from: number, d: number) => (d - from + 7) % 7;

export function plan(input: PlanInput): Plan {
  const days: (PlannedDay | null)[] = Array(7).fill(null);
  const warnings: string[] = [];
  const busy = new Set(input.busy);
  busy.forEach((d) => (days[d] = { kind: "busy", why: "You marked this day as busy." }));
  const free = () => DAYS.map((_, i) => i).filter((i) => days[i] === null);

  // 1. Long run: your chosen day, or the nearest free one.
  const keyDays: number[] = [];
  let anchor = input.longDay;
  const freeNow = free();
  if (freeNow.length === 0) {
    return { days: days as PlannedDay[], warnings: ["Every day is busy, so there's nothing to plan."] };
  }
  if (busy.has(anchor)) {
    anchor = [...freeNow].sort((a, b) => dist(a, input.longDay) - dist(b, input.longDay) || a - b)[0];
    warnings.push(`Your long-run day is busy, so the long run moved to ${DAYS[anchor]}.`);
    days[anchor] = { kind: "long", why: "Moved here: the closest free day to your usual long-run day." };
  } else {
    days[anchor] = { kind: "long", why: "Your long-run day." };
  }
  keyDays.push(anchor);

  // 2. Intervals, then threshold: as far from the other hard runs as possible.
  const quality: { kind: Kind; on: boolean; label: string }[] = [
    { kind: "intervals", on: input.intervals, label: "Intervals" },
    { kind: "threshold", on: input.threshold, label: "Threshold" },
  ];
  for (const q of quality) {
    if (!q.on) continue;
    const options = free();
    if (options.length === 0) {
      warnings.push(`No free day left for ${q.label.toLowerCase()}.`);
      continue;
    }
    const best = options
      .map((d) => ({ d, gap: Math.min(...keyDays.map((k) => dist(d, k))) }))
      .sort((a, b) => b.gap - a.gap || after(anchor, a.d) - after(anchor, b.d))[0];
    days[best.d] = {
      kind: q.kind,
      why:
        best.gap >= 2
          ? "As far as possible from the other hard runs, with at least a day between them."
          : "The only day left, so it sits next to another hard run.",
    };
    if (best.gap < 2) warnings.push(`${q.label} ends up next to another hard run. Free up a day if you can.`);
    keyDays.push(best.d);
  }

  // 3. Lower-body days: never back to back, never the day after the long run.
  const lowerDays: number[] = [];
  for (let i = 0; i < input.lower; i++) {
    const options = free();
    if (options.length === 0) {
      warnings.push(`Only ${lowerDays.length} of ${input.lower} lower-body days fit.`);
      break;
    }
    const best = options
      .map((d) => {
        const gap = lowerDays.length ? Math.min(...lowerDays.map((l) => dist(d, l))) : 3;
        const afterLong = d === next(anchor);
        return { d, score: Math.min(gap, 3) * 10 - (gap < 2 ? 100 : 0) - (afterLong ? 25 : 0), gap, afterLong };
      })
      .sort((a, b) => b.score - a.score || a.d - b.d)[0];
    if (best.gap < 2) warnings.push("Two lower-body days end up back to back. Drop one or free a day.");
    if (best.afterLong) warnings.push("A lower-body day lands right after the long run.");
    days[best.d] = {
      kind: "lower",
      why: best.afterLong
        ? "The only day left, so it lands right after the long run. Keep it light."
        : best.gap < 2
          ? "The only day left, so it sits next to the other leg day."
          : lowerDays.length
            ? "Spread out from the other leg day, and not right after the long run."
            : "Not the day after the long run, when your legs need it most.",
    };
    lowerDays.push(best.d);
  }

  // 4. Upper-body days: any free day; they don't touch the legs.
  let upperPlaced = 0;
  for (let i = 0; i < input.upper; i++) {
    const options = free();
    if (options.length === 0) break;
    const upperDays = days.map((d, idx) => (d?.kind === "upper" ? idx : -1)).filter((x) => x >= 0);
    const best = options
      .map((d) => ({ d, gap: upperDays.length ? Math.min(...upperDays.map((u) => dist(d, u))) : 3 }))
      .sort((a, b) => b.gap - a.gap || a.d - b.d)[0];
    days[best.d] = { kind: "upper", why: "Upper body fits anywhere: it leaves your legs fresh for the runs." };
    upperPlaced++;
  }

  // 5. Easy runs: free days first, not the day before a hard run if avoidable;
  //    then doubled up with an upper-body day.
  let easyPlaced = 0;
  for (let i = 0; i < input.easyRuns; i++) {
    const options = free();
    if (options.length) {
      const best = options
        .map((d) => ({ d, beforeHard: keyDays.includes(next(d)) }))
        .sort((a, b) => Number(a.beforeHard) - Number(b.beforeHard) || a.d - b.d)[0];
      days[best.d] = { kind: "easy", why: "Easy kilometres on a free day." };
      easyPlaced++;
      continue;
    }
    const upperDay = days.findIndex((d) => d?.kind === "upper");
    if (upperDay >= 0) {
      days[upperDay] = { kind: "easy+upper", why: "No free days left, so the easy run doubles up with upper body." };
      easyPlaced++;
    }
  }

  // Lifts that couldn't be placed: take over an easy-run day if there's room to give.
  const missingUpper = input.upper - upperPlaced;
  if (missingUpper > 0) warnings.push(`Only ${upperPlaced} of ${input.upper} upper-body days fit.`);
  if (easyPlaced < input.easyRuns) warnings.push(`Only ${easyPlaced} of ${input.easyRuns} easy runs fit.`);

  for (let i = 0; i < 7; i++) {
    if (days[i] === null) {
      const beforeHard = keyDays.includes(next(i));
      const afterHard = keyDays.includes(prev(i));
      days[i] = {
        kind: "rest",
        why: beforeHard ? "Rest before a hard run." : afterHard ? "Rest after a hard run." : "Nothing scheduled.",
      };
    }
  }

  return { days: days as PlannedDay[], warnings };
}

export const kindLabel: Record<Kind, string> = {
  long: "Long run",
  intervals: "Intervals",
  threshold: "Threshold run",
  easy: "Easy run",
  upper: "Upper body",
  lower: "Lower body",
  "easy+upper": "Easy run + upper body",
  rest: "Rest",
  busy: "Busy",
};

export const kindTag: Record<Kind, string> = {
  long: "Run · key",
  intervals: "Run · key",
  threshold: "Run · key",
  easy: "Run",
  upper: "Lift",
  lower: "Lift",
  "easy+upper": "Run + lift",
  rest: "—",
  busy: "—",
};
