// Source-agnostic health data. Every reader (Apple Health now, Garmin later,
// the demo generator) produces RawHealth; everything downstream works on it.
// Times are epoch milliseconds, so day bucketing can follow any time zone.

export type Sport = "run" | "strength" | "ride" | "walk" | "swim" | "other";

/** Sleep stage: 0 = core/light/unspecified, 1 = deep, 2 = REM. */
export type SleepStage = 0 | 1 | 2;

export interface Workout {
  t: number;
  dur: number; // minutes
  sport: Sport;
  km?: number;
  avgHr?: number;
  maxHr?: number;
}

export interface RawHealth {
  source: "apple" | "garmin" | "demo";
  /** Label for what the HRV numbers are (Apple reports SDNN, Garmin RMSSD). */
  hrvKind: "SDNN" | "RMSSD";
  createdAt: number;
  rhr: [number, number][];
  hrv: [number, number][];
  vo2: [number, number][];
  sleep: [number, number, SleepStage][];
  workouts: Workout[];
}
