import { useMemo, useState } from "react";
import { DAYS, kindLabel, kindTag, plan, type Kind } from "./runLiftPlan";

const tone: Partial<Record<Kind, string>> = {
  long: "text-accent",
  intervals: "text-accent",
  threshold: "text-accent",
  busy: "text-muted",
  rest: "text-muted",
};

function Toggle({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: string; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`min-h-11 min-w-11 border px-3 font-mono text-[13px] transition-colors ${
        on ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Stepper({ label, value, set, max = 3 }: { label: string; value: number; set: (n: number) => void; max?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[12px] uppercase text-muted">{label}</span>
      <div className="flex items-center">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value === 0}
          onClick={() => set(value - 1)}
          className="h-11 w-11 border border-ink bg-surface text-[18px] disabled:border-line-strong disabled:text-muted"
        >
          −
        </button>
        <output aria-live="polite" className="flex h-11 w-12 items-center justify-center border-y border-ink bg-surface font-mono text-[15px]">
          {value}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value === max}
          onClick={() => set(value + 1)}
          className="h-11 w-11 border border-ink bg-surface text-[18px] disabled:border-line-strong disabled:text-muted"
        >
          +
        </button>
      </div>
    </div>
  );
}

export function RunLiftPlanner() {
  // Defaults are my own week: long run Sunday, intervals, threshold, 2 upper, 2 lower.
  const [longDay, setLongDay] = useState(0);
  const [intervals, setIntervals] = useState(true);
  const [threshold, setThreshold] = useState(true);
  const [easyRuns, setEasyRuns] = useState(0);
  const [upper, setUpper] = useState(2);
  const [lower, setLower] = useState(2);
  const [busy, setBusy] = useState<number[]>([]);

  const result = useMemo(
    () => plan({ longDay, intervals, threshold, easyRuns, upper, lower, busy }),
    [longDay, intervals, threshold, easyRuns, upper, lower, busy],
  );

  const toggleBusy = (d: number) => setBusy((b) => (b.includes(d) ? b.filter((x) => x !== d) : [...b, d]));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-x-10 gap-y-6">
        <fieldset className="flex flex-col">
          <legend className="mb-2 font-mono text-[12px] uppercase text-muted">Long run on</legend>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d, i) => (
              <Toggle key={d} on={longDay === i} onClick={() => setLongDay(i)}>{d}</Toggle>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col">
          <legend className="mb-2 font-mono text-[12px] uppercase text-muted">Busy days</legend>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d, i) => (
              <Toggle key={d} on={busy.includes(i)} onClick={() => toggleBusy(i)} label={`${d} busy`}>{d}</Toggle>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-wrap items-end gap-x-8 gap-y-6">
        <fieldset className="flex flex-col">
          <legend className="mb-2 font-mono text-[12px] uppercase text-muted">Hard runs</legend>
          <div className="flex gap-1.5">
            <Toggle on={intervals} onClick={() => setIntervals(!intervals)}>Intervals</Toggle>
            <Toggle on={threshold} onClick={() => setThreshold(!threshold)}>Threshold</Toggle>
          </div>
        </fieldset>
        <Stepper label="Easy runs" value={easyRuns} set={setEasyRuns} />
        <Stepper label="Upper days" value={upper} set={setUpper} />
        <Stepper label="Lower days" value={lower} set={setLower} />
      </div>

      <section aria-live="polite" className="border-t border-ink pt-5">
        <h3 className="font-mono text-[12px] uppercase text-muted">Your week</h3>
        <ol className="mt-2">
          {result.days.map((d, i) => (
            <li key={DAYS[i]} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line-2 py-3">
              <span className="w-10 font-mono text-[13px] text-muted">{DAYS[i]}</span>
              <span className={`min-w-[180px] flex-[0_1_240px] text-[15px] font-semibold ${tone[d.kind] ?? "text-ink"}`}>
                {kindLabel[d.kind]}
              </span>
              <span className="flex-[1_1_260px] text-[14px] leading-snug text-ink-2">{d.why}</span>
              <span className="font-mono text-[12px] text-muted">{kindTag[d.kind]}</span>
            </li>
          ))}
        </ol>
        {result.warnings.length > 0 && (
          <ul className="mt-4 flex flex-col gap-2 border-l-[3px] border-change bg-change-bg px-4 py-3">
            {result.warnings.map((w) => (
              <li key={w} className="text-[14px] text-change">{w}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
