// Made-up data for the public page: a runner on a 3-run, 4-lift week.
// Seeded, so everyone sees the same demo. None of it is anyone's real data.
import type { RawHealth, Workout } from "./types";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function demoHealth(now = Date.now()): RawHealth {
  const r = rng(42);
  const noise = (s: number) => (r() + r() + r() - 1.5) * s;
  const DAY = 86400000;
  const today = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  const out: RawHealth = { source: "demo", hrvKind: "SDNN", createdAt: now, rhr: [], hrv: [], vo2: [], sleep: [], workouts: [] };

  for (let i = 400; i >= 0; i--) {
    const day = today - i * DAY;
    const progress = 1 - i / 400; // fitness slowly improves over the year
    const wd = new Date(day).getUTCDay();
    const hardBefore = wd === 1 || wd === 4 || wd === 6; // the day after a key run

    out.rhr.push([day + 7 * 3600000, Math.round(52 - 4 * progress + (hardBefore ? 1.5 : 0) + noise(2))]);
    for (let k = 0; k < 3; k++) out.hrv.push([day + (2 + k * 7) * 3600000, Math.max(25, 68 + 10 * progress - (hardBefore ? 6 : 0) + noise(18))]);
    if (wd === 0) out.vo2.push([day + 12 * 3600000, +(54 + 3 * progress + noise(0.6)).toFixed(1)]);

    // Sleep ends around 07:00, split into stages.
    const total = 400 + noise(70) + (wd === 5 || wd === 6 ? 30 : 0);
    let t = day + 7 * 3600000 - total * 60000;
    const deep = total * (0.15 + noise(0.03)), rem = total * (0.22 + noise(0.04));
    const parts: [number, 0 | 1 | 2][] = [[deep * 0.6, 1], [total * 0.25, 0], [rem * 0.4, 2], [deep * 0.4, 1], [total - deep - rem - total * 0.25, 0], [rem * 0.6, 2]];
    for (const [min, stage] of parts) {
      out.sleep.push([t, t + min * 60000, stage]);
      t += min * 60000;
    }

    if (r() < 0.08) continue; // a missed session now and then
    const at = day + 14 * 3600000;
    const pace = 5.2 - 0.5 * progress; // min/km, easy-ish
    const w = (x: Omit<Workout, "t">) => out.workouts.push({ t: at, ...x });
    if (wd === 0) {
      const km = 15 + 4 * progress + noise(2);
      w({ sport: "run", km, dur: km * pace, avgHr: 150 + noise(4), maxHr: 168 + noise(4) });
    } else if (wd === 3) {
      w({ sport: "run", km: 10 + noise(1), dur: 48 + noise(4), avgHr: 160 + noise(4), maxHr: 182 + noise(3) });
    } else if (wd === 5) {
      w({ sport: "run", km: 9 + noise(1), dur: 42 + noise(3), avgHr: 162 + noise(3), maxHr: 176 + noise(3) });
    } else {
      w({ sport: "strength", dur: 55 + noise(10), avgHr: 98 + noise(8), maxHr: 135 + noise(10) });
    }
  }
  return out;
}
