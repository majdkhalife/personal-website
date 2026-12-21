import { useMemo, useRef, useState, type ReactNode } from "react";
import type { RawHealth } from "../health/types";
import { demoHealth } from "../health/demo";
import { addDays, buildModel, range, rolling, sleepTotal, summarize, weeks, type Model } from "../health/aggregate";
import { DotsAndLine, Legend, StackedBars, TableView } from "../health/charts";
import { SERIES } from "../health/palette";

const STORE = "health-dashboard-v1";
const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ZONES = Array.from(new Set([browserTz, "America/Toronto", "America/Vancouver", "Europe/London", "Europe/Paris", "Asia/Dubai", "UTC"]));

function loadSaved(): RawHealth | null {
  try {
    const s = localStorage.getItem(STORE);
    return s ? (JSON.parse(s) as RawHealth) : null;
  } catch {
    return null;
  }
}

const hm = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`;
const signed = (v: number, digits = 0) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v).toFixed(digits)}`;
const shortDate = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });
const clock = (min: number) => {
  const total = Math.round(min * 60);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};
const pace = (min: number, km: number) => {
  const p = min / km;
  return `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, "0")} /km`;
};

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1 border border-line bg-surface p-4">
      <span className="font-mono text-[12px] uppercase text-muted">{label}</span>
      <span className="font-display text-[28px] font-semibold leading-tight">{value}</span>
      <span className="text-[13px] leading-snug text-ink-2">{sub}</span>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 border border-line bg-surface p-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-[18px] font-semibold">{title}</h3>
        {note && <p className="text-[13px] leading-snug text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export function TrainingDashboard() {
  const [raw, setRaw] = useState<RawHealth>(() => loadSaved() ?? demoHealth());
  const [tz, setTz] = useState(browserTz);
  const [span, setSpan] = useState(12); // weeks
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const model = useMemo(() => buildModel(raw, tz), [raw, tz]);

  const onFile = (file: File) => {
    setError(null);
    setProgress(0);
    const worker = new Worker(new URL("../health/worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e) => {
      const msg = e.data as { type: string; p?: number; data?: RawHealth; message?: string };
      if (msg.type === "progress") setProgress(msg.p ?? 0);
      else if (msg.type === "done" && msg.data) {
        setRaw(msg.data);
        setProgress(null);
        try {
          localStorage.setItem(STORE, JSON.stringify(msg.data));
          setSaveNote("Saved in this browser, so you won't need to load it again.");
        } catch {
          setSaveNote("Couldn't save it in this browser, so you'll need to load the file again next visit.");
        }
        worker.terminate();
      } else if (msg.type === "error") {
        setError(msg.message ?? "Couldn't read that file.");
        setProgress(null);
        worker.terminate();
      }
    };
    worker.postMessage(file);
  };

  const forget = () => {
    try {
      localStorage.removeItem(STORE);
    } catch {
      /* storage unavailable: nothing saved */
    }
    setSaveNote(null);
    setRaw(demoHealth());
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className={`self-start px-2.5 py-1 font-mono text-[12px] ${raw.source === "demo" ? "bg-line-2 text-ink-2" : "bg-ink text-paper"}`}>
            {raw.source === "demo" ? "DEMO DATA" : "YOUR APPLE HEALTH DATA"}
          </span>
          {model && <span className="font-mono text-[12px] text-muted">Through {model.asOf}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={input}
            type="file"
            accept=".zip,.xml"
            className="sr-only"
            id="health-file"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={progress !== null}
            className="min-h-11 bg-accent px-4 text-[15px] font-semibold text-white hover:bg-accent-ink disabled:opacity-60"
          >
            Load my Apple Health export
          </button>
          {raw.source !== "demo" && (
            <button type="button" onClick={forget} className="min-h-11 border border-ink px-4 text-[15px] font-semibold hover:bg-paper">
              Forget my data
            </button>
          )}
        </div>
      </div>

      <p className="-mt-2 text-[13px] leading-relaxed text-muted">
        On your iPhone: Health › your profile picture › Export All Health Data, then load the export.zip here. It's read in
        this browser; nothing is uploaded. {saveNote}
      </p>

      {progress !== null && (
        <div role="status" className="flex flex-col gap-2">
          <span className="text-[14px]">Reading your export… {Math.round(progress * 100)}%</span>
          <div className="h-1.5 bg-line-2">
            <div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
      {error && <p role="alert" className="border-l-[3px] border-change bg-change-bg px-4 py-3 text-[14px] text-change">{error}</p>}

      <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-y border-line py-4">
        <fieldset className="flex flex-col">
          <legend className="mb-2 font-mono text-[12px] uppercase text-muted">Range</legend>
          <div className="flex gap-1.5">
            {[
              [4, "4 weeks"],
              [12, "12 weeks"],
              [52, "1 year"],
            ].map(([n, label]) => (
              <button
                key={n}
                type="button"
                aria-pressed={span === n}
                onClick={() => setSpan(n as number)}
                className={`min-h-11 border px-3 font-mono text-[13px] ${span === n ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface hover:border-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-2">
          <span className="font-mono text-[12px] uppercase text-muted">Days start in</span>
          <select value={tz} onChange={(e) => setTz(e.target.value)} className="min-h-11 border border-line-strong bg-surface px-3 text-[14px]">
            {ZONES.map((z) => (
              <option key={z} value={z}>{z === browserTz ? `${z} (this device)` : z}</option>
            ))}
          </select>
        </label>
      </div>

      {model ? <Body model={model} span={span} hrvKind={raw.hrvKind} /> : <p className="text-[15px] text-ink-2">That export didn't contain any of the data this dashboard uses.</p>}
    </div>
  );
}

function Body({ model, span, hrvKind }: { model: Model; span: number; hrvKind: string }) {
  const s = summarize(model);
  const wk = weeks(model, span);
  const from = addDays(model.asOf, -(span * 7) + 1);
  const days = range(model, from);
  const rhrAvg = rolling(days, model, (d) => d.rhr);
  const hrvAvg = rolling(days, model, (d) => d.hrv);
  const nights = range(model, addDays(model.asOf, -29));
  const runs = model.sessions.filter((x) => x.sport === "run").slice(-8).reverse();
  const labelEvery = span > 20 ? 8 : span > 8 ? 2 : 1;

  const ratioText = !Number.isFinite(s.loadRatio)
    ? "Not enough training in the last 4 weeks."
    : s.loadRatio < 0.8
      ? "Lighter than your last 4 weeks."
      : s.loadRatio <= 1.3
        ? "In line with your last 4 weeks."
        : "Well above your last 4 weeks.";

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        <Tile
          label="Resting HR · 7 d"
          value={Number.isFinite(s.rhr.now) ? `${s.rhr.now.toFixed(0)} bpm` : "–"}
          sub={Number.isFinite(s.rhr.base) && Number.isFinite(s.rhr.now) ? `${signed(s.rhr.now - s.rhr.base, 1)} vs 4-week baseline` : "No baseline yet"}
        />
        <Tile
          label={`HRV (${hrvKind}) · 7 d`}
          value={Number.isFinite(s.hrv.now) ? `${s.hrv.now.toFixed(0)} ms` : "–"}
          sub={Number.isFinite(s.hrv.base) && Number.isFinite(s.hrv.now) ? `${signed(s.hrv.now - s.hrv.base)} ms vs 4-week baseline` : "No baseline yet"}
        />
        <Tile
          label="Sleep · 7 nights"
          value={Number.isFinite(s.sleep.now) ? hm(s.sleep.now) : "–"}
          sub={Number.isFinite(s.sleep.base) && Number.isFinite(s.sleep.now) ? `${signed(s.sleep.now - s.sleep.base)} min vs baseline` : "No baseline yet"}
        />
        <Tile label="Running · 7 d" value={`${s.runKm7.toFixed(1)} km`} sub={`${s.runs7} runs, ${s.lifts7} lifts`} />
        <Tile label="Load ratio" value={Number.isFinite(s.loadRatio) ? s.loadRatio.toFixed(2) : "–"} sub={ratioText} />
        <Tile label="VO2 max" value={s.vo2 ? s.vo2.value.toFixed(1) : "–"} sub={s.vo2 ? `Watch estimate, ${shortDate(s.vo2.date)}` : "No estimate"} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))] gap-4">
        <Panel title="Weekly training load" note="Heart-rate based (TRIMP). Lifting barely raises heart rate, so lifts count for little here; the tooltip shows them.">
          <Legend items={[{ name: "Running", color: SERIES.blue }, { name: "Other training", color: SERIES.orange }]} />
          <StackedBars
            ariaLabel="Weekly training load, running and other training"
            unit="load"
            labelEvery={labelEvery}
            colors={[SERIES.blue, SERIES.orange]}
            data={wk.map((w) => ({
              label: shortDate(w.start),
              values: [w.runLoad, w.otherLoad],
              tip: (
                <>
                  <div className="font-mono text-[12px] text-muted">Week of {shortDate(w.start)}{w.start > addDays(model.asOf, -7) ? " (so far)" : ""}</div>
                  <div>Running: {Math.round(w.runLoad)}</div>
                  <div>Other: {Math.round(w.otherLoad)}</div>
                  <div>{w.runs} runs · {w.lifts} lifts</div>
                </>
              ),
            }))}
          />
          <TableView head={["Week of", "Running load", "Other load", "Runs", "Lifts"]} rows={wk.map((w) => [w.start, Math.round(w.runLoad), Math.round(w.otherLoad), w.runs, w.lifts])} />
        </Panel>

        <Panel title="Weekly running distance">
          <StackedBars
            ariaLabel="Weekly running distance in kilometres"
            unit="km"
            labelEvery={labelEvery}
            colors={[SERIES.blue]}
            data={wk.map((w) => ({
              label: shortDate(w.start),
              values: [w.runKm],
              tip: (
                <>
                  <div className="font-mono text-[12px] text-muted">Week of {shortDate(w.start)}{w.start > addDays(model.asOf, -7) ? " (so far)" : ""}</div>
                  <div>{w.runKm.toFixed(1)} km over {w.runs} runs</div>
                </>
              ),
            }))}
          />
          <TableView head={["Week of", "km", "Runs"]} rows={wk.map((w) => [w.start, w.runKm.toFixed(1), w.runs])} />
        </Panel>

        <Panel title="Resting heart rate" note="Dots are single days; the line is the 7-day average.">
          <DotsAndLine
            ariaLabel="Resting heart rate per day with 7-day average"
            unit="bpm"
            data={days.map((d, i) => ({ date: d.date, value: d.rhr, avg: rhrAvg[i] }))}
          />
          <TableView head={["Date", "bpm", "7-day avg"]} rows={days.filter((d) => d.rhr !== undefined).reverse().map((d) => [d.date, d.rhr!.toFixed(0), rhrAvg[days.indexOf(d)]?.toFixed(1) ?? "–"])} />
        </Panel>

        <Panel title={`Heart rate variability (${hrvKind})`} note="Compare against your own trend, not other people's numbers. Apple and Garmin measure HRV differently.">
          <DotsAndLine
            ariaLabel="Heart rate variability per day with 7-day average"
            unit="ms"
            data={days.map((d, i) => ({ date: d.date, value: d.hrv, avg: hrvAvg[i] }))}
          />
          <TableView head={["Date", "ms", "7-day avg"]} rows={days.filter((d) => d.hrv !== undefined).reverse().map((d) => [d.date, d.hrv!.toFixed(0), hrvAvg[days.indexOf(d)]?.toFixed(1) ?? "–"])} />
        </Panel>

        <Panel title="Sleep, last 30 nights" note="Each night is dated by the morning you woke up.">
          <Legend items={[{ name: "Deep", color: SERIES.deep }, { name: "Core", color: SERIES.core }, { name: "REM", color: SERIES.rem }]} />
          <StackedBars
            ariaLabel="Sleep per night by stage, last 30 nights"
            unit="h"
            labelEvery={7}
            colors={[SERIES.deep, SERIES.core, SERIES.rem]}
            data={nights.map((d) => ({
              label: shortDate(d.date),
              values: d.sleep ? [d.sleep.deep / 60, d.sleep.core / 60, d.sleep.rem / 60] : [0, 0, 0],
              tip: d.sleep ? (
                <>
                  <div className="font-mono text-[12px] text-muted">{shortDate(d.date)}</div>
                  <div>Total {hm(sleepTotal(d)!)}</div>
                  <div>Deep {hm(d.sleep.deep)} · Core {hm(d.sleep.core)} · REM {hm(d.sleep.rem)}</div>
                </>
              ) : (
                <div>{shortDate(d.date)}: no sleep recorded</div>
              ),
            }))}
          />
          <TableView
            head={["Night ending", "Total", "Deep", "Core", "REM"]}
            rows={[...nights].reverse().filter((d) => d.sleep).map((d) => [d.date, hm(sleepTotal(d)!), hm(d.sleep!.deep), hm(d.sleep!.core), hm(d.sleep!.rem)])}
          />
        </Panel>

        <Panel title="Recent runs">
          {runs.length === 0 ? (
            <p className="text-[14px] text-muted">No runs recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-ink text-left font-mono text-[12px] text-muted">
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Distance</th>
                    <th className="py-2 pr-3 font-medium">Time</th>
                    <th className="py-2 pr-3 font-medium">Pace</th>
                    <th className="py-2 font-medium">Avg HR</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.t} className="border-b border-line-2">
                      <td className="py-2 pr-3">{shortDate(r.date)}</td>
                      <td className="py-2 pr-3 font-mono">{r.km ? `${r.km.toFixed(2)} km` : "–"}</td>
                      <td className="py-2 pr-3 font-mono">{clock(r.dur)}</td>
                      <td className="py-2 pr-3 font-mono">{r.km ? pace(r.dur, r.km) : "–"}</td>
                      <td className="py-2 font-mono">{r.avgHr ? `${Math.round(r.avgHr)} bpm` : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
