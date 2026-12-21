import { useState } from "react";

// My real training week: three key runs and four lifts.
// Scenarios override individual days to show how I adjust.
type Day = "SUN" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";
interface Session {
  what: string;
  kind: "Run" | "Lift" | "Rest" | "—";
}

const baseWeek: Record<Day, Session> = {
  SUN: { what: "Long run", kind: "Run" },
  MON: { what: "Upper body", kind: "Lift" },
  TUE: { what: "Lower body", kind: "Lift" },
  WED: { what: "Intervals", kind: "Run" },
  THU: { what: "Upper body", kind: "Lift" },
  FRI: { what: "Threshold run", kind: "Run" },
  SAT: { what: "Lower body", kind: "Lift" },
};

interface Scenario {
  id: string;
  label: string;
  changes: Partial<Record<Day, Session>>;
  why: string;
}

const scenarios: Scenario[] = [
  {
    id: "normal",
    label: "A normal week",
    changes: {},
    why: "Three key runs (long run, intervals, threshold) with a day between each, and four lifts that alternate upper and lower around them.",
  },
  {
    id: "late",
    label: "Work ran late on Wednesday",
    changes: {
      WED: { what: "Rest", kind: "Rest" },
      THU: { what: "Intervals (moved) + upper body", kind: "Run" },
      FRI: { what: "Easy run (threshold skipped)", kind: "Run" },
    },
    why: "Quality moves a day, but it never stacks. Intervals go to Thursday, so Friday's threshold becomes an easy run instead of two hard days back to back. Missing one quality session costs almost nothing.",
  },
  {
    id: "legs",
    label: "Legs are wrecked after Tuesday's lower day",
    changes: {
      WED: { what: "Upper body (moved from Thursday)", kind: "Lift" },
      THU: { what: "Intervals (moved)", kind: "Run" },
      FRI: { what: "Easy run (threshold skipped)", kind: "Run" },
    },
    why: "Intervals on dead legs are junk. Swap Wednesday and Thursday so the upper-body day comes first, give the legs another day, then drop Friday to easy so the hard runs don't land back to back.",
  },
  {
    id: "missed",
    label: "I missed Sunday's long run",
    changes: {
      SUN: { what: "Missed", kind: "—" },
      MON: { what: "Upper body + short easy long run", kind: "Run" },
    },
    why: "Don't cram it back at full length. A shorter, fully easy run on Monday keeps some of the aerobic work, and upper body doesn't touch the legs. If Monday's packed, skip it and move on.",
  },
];

const days = Object.keys(baseWeek) as Day[];

export function RaceWeekPlanner({ compact = false }: { compact?: boolean }) {
  const [id, setId] = useState("normal");
  const scenario = scenarios.find((s) => s.id === id)!;

  return (
    <div className="flex flex-col gap-6">
      {!compact && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-3 font-mono text-[12px] uppercase text-muted">What happened this week?</legend>
          {scenarios.map((s) => {
            const on = s.id === id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => setId(s.id)}
                className={`min-h-11 border px-4 text-left text-[15px] font-medium transition-colors ${
                  on ? "border-ink bg-ink text-paper" : "border-ink bg-surface text-ink hover:bg-paper"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </fieldset>
      )}

      <div>
        <div className="flex justify-between font-mono text-[12px] uppercase text-muted">
          <span>My week</span>
          <span>Goal pace 4:16 /km</span>
        </div>
        <ol className="mt-2" aria-live="polite">
          {days.map((d) => {
            const changed = scenario.changes[d];
            const s = changed ?? baseWeek[d];
            return (
              <li
                key={d}
                className={`flex items-baseline gap-4 border-b border-line-2 py-2.5 ${
                  changed ? "-mx-3 border-l-[3px] border-l-change bg-change-bg px-3" : ""
                }`}
              >
                <span className="w-10 font-mono text-[13px] text-muted">{d}</span>
                <span className={`flex-1 text-[15px] font-medium ${changed ? "text-change" : ""}`}>
                  {s.what}
                  {changed && <span className="sr-only"> (changed)</span>}
                </span>
                <span className="font-mono text-[13px] text-ink-2">{s.kind}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {!compact && (
        <p className="border-t border-ink pt-4 text-[16px] leading-relaxed text-ink">{scenario.why}</p>
      )}
    </div>
  );
}
