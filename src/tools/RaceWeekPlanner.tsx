import { useState } from "react";

// A sample week for a sub-90 half marathon: 4 runs, 2 lifts.
// Edit the sessions here; scenarios below override individual days.
type Day = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";
interface Session {
  what: string;
  detail: string;
}

const baseWeek: Record<Day, Session> = {
  MON: { what: "Easy run", detail: "8 km" },
  TUE: { what: "Lift: lower body", detail: "45 min" },
  WED: { what: "Intervals", detail: "6 × 1 km" },
  THU: { what: "Easy run + upper body", detail: "6 km" },
  FRI: { what: "Rest", detail: "–" },
  SAT: { what: "Long run, last 5 km at goal pace", detail: "18 km" },
  SUN: { what: "Mobility", detail: "20 min" },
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
    why: "One quality session, one long run, easy kilometres between, and lifting placed so my legs are fresh for the two hard days.",
  },
  {
    id: "late",
    label: "Work ran late on Wednesday",
    changes: {
      WED: { what: "Easy run or rest", detail: "0–5 km" },
      THU: { what: "Intervals (moved)", detail: "6 × 1 km" },
      FRI: { what: "Lift: upper body (moved)", detail: "40 min" },
    },
    why: "Quality moves a day; it never stacks. Intervals go to Thursday, and Thursday's lift slides to Friday so Saturday's long run still gets fresh legs.",
  },
  {
    id: "missed",
    label: "I missed Saturday's long run",
    changes: {
      SAT: { what: "Missed", detail: "–" },
      SUN: { what: "Easy long run (shortened)", detail: "14 km" },
    },
    why: "Don't cram it back. Sunday gets a shorter, fully easy long run, and the goal-pace work waits for next week.",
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
                className={`min-h-11 border px-4 text-[15px] font-medium transition-colors ${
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
          <span>{compact ? "Sample week" : "This week"}</span>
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
                <span className="font-mono text-[13px] text-ink-2">{s.detail}</span>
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
