import { useMemo, useState } from "react";
import { carbs, meals, proteins, type Moment } from "../data/meals";

const times = [
  { label: "10 min", max: 10 },
  { label: "20 min", max: 20 },
  { label: "30 min", max: 30 },
  { label: "No rush", max: Infinity },
];

const moments: { id: Moment; label: string }[] = [
  { id: "after-run", label: "After a run" },
  { id: "before-run", label: "Before a run" },
  { id: "any", label: "Anything" },
];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-11 border px-4 text-[15px] font-medium transition-colors ${
        on ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

export function MealPicker() {
  const [have, setHave] = useState<Set<string>>(() => new Set([...proteins, ...carbs]));
  const [max, setMax] = useState(30);
  const [moment, setMoment] = useState<Moment>("after-run");
  const [showAll, setShowAll] = useState(false);

  const results = useMemo(
    () =>
      meals
        .filter((m) => have.has(m.protein) && have.has(m.carb) && m.minutes <= max)
        .filter((m) => moment === "any" || m.moment === moment || m.moment === "any")
        .sort((a, b) => Number(b.moment === moment) - Number(a.moment === moment) || a.minutes - b.minutes),
    [have, max, moment],
  );
  const shown = showAll ? results : results.slice(0, 3);

  return (
    <div className="flex flex-col gap-7">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-mono text-[12px] uppercase text-muted">What do you have?</legend>
        <div className="flex flex-wrap gap-2">
          {proteins.map((p) => (
            <Chip key={p} on={have.has(p)} onClick={() => setHave(toggle(have, p))}>{p}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {carbs.map((c) => (
            <Chip key={c} on={have.has(c)} onClick={() => setHave(toggle(have, c))}>{c}</Chip>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-x-10 gap-y-6">
        <fieldset className="flex flex-col">
          <legend className="mb-3 font-mono text-[12px] uppercase text-muted">How much time?</legend>
          <div className="flex flex-wrap gap-2">
            {times.map((t) => (
              <Chip key={t.label} on={max === t.max} onClick={() => setMax(t.max)}>{t.label}</Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col">
          <legend className="mb-3 font-mono text-[12px] uppercase text-muted">When?</legend>
          <div className="flex flex-wrap gap-2">
            {moments.map((m) => (
              <Chip key={m.id} on={moment === m.id} onClick={() => setMoment(m.id)}>{m.label}</Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <section aria-live="polite" className="flex flex-col gap-3 border-t border-ink pt-5">
        <h3 className="font-mono text-[12px] uppercase text-muted">
          {results.length === 0 ? "Nothing fits" : `${results.length} option${results.length > 1 ? "s" : ""}`}
        </h3>
        {results.length === 0 && (
          <p className="text-[16px] text-ink-2">Nothing matches. Try more time, or add a protein or carb you have.</p>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {shown.map((m) => (
            <li key={m.name} className="flex flex-col gap-2 border border-line bg-surface-2 p-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-[19px] font-semibold leading-tight">{m.name}</span>
                <span className="whitespace-nowrap font-mono text-[13px] text-ink-2">~{m.minutes} min</span>
              </div>
              <span className="font-mono text-[12px] text-muted">{m.protein} · {m.carb}</span>
              <p className="text-[15px] leading-relaxed text-ink-2">{m.steps}</p>
            </li>
          ))}
        </ul>
        {results.length > 3 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="min-h-11 self-start font-mono text-[14px] text-accent hover:text-accent-ink"
          >
            {showAll ? "Show fewer" : `Show all ${results.length}`}
          </button>
        )}
      </section>
    </div>
  );
}
