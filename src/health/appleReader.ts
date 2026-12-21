// Reads an Apple Health export (export.zip, or the export.xml inside it) in a
// streaming pass, so a multi-gigabyte file never has to fit in memory. Only
// the handful of record types the dashboard needs are kept.
import { Unzip, UnzipInflate } from "fflate";
import type { RawHealth, SleepStage, Sport, Workout } from "./types";

const TAG = /<(Record|Workout|WorkoutStatistics)\s([^>]*?)(\/?)>|<\/Workout>/g;
const ATTR = /(\w+)="([^"]*)"/g;
const TYPE = /type="HK(?:Quantity|Category)TypeIdentifier(\w+)"/;

function attrs(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  ATTR.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ATTR.exec(body))) out[m[1]] = m[2];
  return out;
}

/** "2026-12-21 08:26:26 +0400" -> epoch ms */
export function parseAppleDate(s: string): number {
  const y = +s.slice(0, 4), mo = +s.slice(5, 7) - 1, d = +s.slice(8, 10);
  const h = +s.slice(11, 13), mi = +s.slice(14, 16), se = +s.slice(17, 19);
  const sign = s[20] === "-" ? -1 : 1;
  const off = sign * (+s.slice(21, 23) * 60 + +s.slice(23, 25));
  return Date.UTC(y, mo, d, h, mi, se) - off * 60000;
}

const sportOf = (t: string): Sport => {
  if (t === "Running") return "run";
  if (t === "TraditionalStrengthTraining" || t === "FunctionalStrengthTraining" || t === "CoreTraining") return "strength";
  if (t === "Cycling") return "ride";
  if (t === "Walking" || t === "Hiking") return "walk";
  if (t === "Swimming") return "swim";
  return "other";
};

const STAGE: Record<string, SleepStage> = {
  HKCategoryValueSleepAnalysisAsleepCore: 0,
  HKCategoryValueSleepAnalysisAsleepUnspecified: 0,
  HKCategoryValueSleepAnalysisAsleep: 0,
  HKCategoryValueSleepAnalysisAsleepDeep: 1,
  HKCategoryValueSleepAnalysisAsleepREM: 2,
};

export class AppleParser {
  out: RawHealth = { source: "apple", hrvKind: "SDNN", createdAt: Date.now(), rhr: [], hrv: [], vo2: [], sleep: [], workouts: [] };
  private carry = "";
  private cur: Workout | null = null;

  push(text: string, final = false) {
    const s = this.carry + text;
    const cut = final ? s.length : s.lastIndexOf(">") + 1;
    TAG.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TAG.exec(s)) && m.index < cut) {
      if (m.index + m[0].length > cut) break;
      const kind = m[1];
      if (!kind) {
        this.endWorkout();
        continue;
      }
      const body = m[2];
      if (kind === "Record") this.record(body);
      else if (kind === "Workout") {
        this.endWorkout();
        this.startWorkout(body);
        if (m[3] === "/") this.endWorkout();
      } else if (this.cur) this.stat(body);
    }
    this.carry = s.slice(cut);
  }

  private record(body: string) {
    const t = TYPE.exec(body);
    if (!t) return;
    const type = t[1];
    if (type !== "RestingHeartRate" && type !== "HeartRateVariabilitySDNN" && type !== "VO2Max" && type !== "SleepAnalysis") return;
    const a = attrs(body);
    const start = parseAppleDate(a.startDate);
    if (type === "SleepAnalysis") {
      const stage = STAGE[a.value];
      if (stage === undefined) return; // in bed / awake
      this.out.sleep.push([start, parseAppleDate(a.endDate), stage]);
      return;
    }
    const v = parseFloat(a.value);
    if (!Number.isFinite(v)) return;
    if (type === "RestingHeartRate") this.out.rhr.push([start, v]);
    else if (type === "HeartRateVariabilitySDNN") this.out.hrv.push([start, v]);
    else this.out.vo2.push([start, v]);
  }

  private startWorkout(body: string) {
    const a = attrs(body);
    const type = (a.workoutActivityType || "").replace("HKWorkoutActivityType", "");
    let dur = parseFloat(a.duration);
    if (a.durationUnit === "sec") dur /= 60;
    if (a.durationUnit === "hr") dur *= 60;
    const w: Workout = { t: parseAppleDate(a.startDate), dur, sport: sportOf(type) };
    // Older exports put distance on the Workout element itself.
    if (a.totalDistance) {
      const d = parseFloat(a.totalDistance);
      w.km = a.totalDistanceUnit === "mi" ? d * 1.609344 : a.totalDistanceUnit === "m" ? d / 1000 : d;
    }
    this.cur = w;
  }

  private stat(body: string) {
    const w = this.cur!;
    const a = attrs(body);
    const type = (a.type || "").replace("HKQuantityTypeIdentifier", "");
    if (type === "HeartRate") {
      if (a.average) w.avgHr = parseFloat(a.average);
      if (a.maximum) w.maxHr = parseFloat(a.maximum);
    } else if (type.startsWith("Distance") && a.sum) {
      const d = parseFloat(a.sum);
      w.km = a.unit === "mi" ? d * 1.609344 : a.unit === "m" ? d / 1000 : a.unit === "yd" ? d * 0.0009144 : d;
    }
  }

  private endWorkout() {
    if (this.cur) {
      if (Number.isFinite(this.cur.dur) && this.cur.dur > 0) this.out.workouts.push(this.cur);
      this.cur = null;
    }
  }

  finish(): RawHealth {
    this.push("", true);
    this.endWorkout();
    const byT = (a: [number, ...unknown[]], b: [number, ...unknown[]]) => a[0] - b[0];
    this.out.rhr.sort(byT);
    this.out.hrv.sort(byT);
    this.out.vo2.sort(byT);
    this.out.sleep.sort(byT);
    this.out.workouts.sort((a, b) => a.t - b.t);
    return this.out;
  }
}

/** Streams a File (zip or xml) through the parser. */
export async function readAppleExport(file: File, onProgress: (fraction: number) => void): Promise<RawHealth> {
  const parser = new AppleParser();
  const decoder = new TextDecoder();
  const isZip = /\.zip$/i.test(file.name);
  let found = !isZip;
  let read = 0;
  let lastReport = 0;

  const unzip = new Unzip();
  unzip.register(UnzipInflate);
  unzip.onfile = (entry) => {
    if (!/(^|\/)export\.xml$/.test(entry.name)) return;
    found = true;
    entry.ondata = (err, data, final) => {
      if (err) throw err;
      parser.push(decoder.decode(data, { stream: !final }), final);
    };
    entry.start();
  };

  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    read += value.length;
    // Feed small slices so each inflated piece (and each decoded string) stays small.
    for (let i = 0; i < value.length; i += 1 << 18) {
      const piece = value.subarray(i, i + (1 << 18));
      if (isZip) unzip.push(piece);
      else parser.push(decoder.decode(piece, { stream: true }));
    }
    if (read - lastReport > 8_000_000) {
      lastReport = read;
      onProgress(read / file.size);
    }
  }
  if (isZip) unzip.push(new Uint8Array(0), true);
  else parser.push(decoder.decode(), true);

  if (!found) throw new Error("No export.xml found in that zip. Use the export.zip from the Health app.");
  onProgress(1);
  return parser.finish();
}
