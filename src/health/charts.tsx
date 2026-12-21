// Small SVG charts for the dashboard: stacked bars and daily dots with a
// 7-day line. Every chart has a hover/focus tooltip and a table view.
import { useEffect, useRef, useState, type ReactNode } from "react";

import { SERIES } from "./palette";
const GRID = "#e7e4dc";
const AXIS_TEXT = "#5b5f69";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const niceMax = (v: number) => {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 90), width - 90);
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap border border-ink bg-surface px-3 py-2 text-[13px] shadow-sm"
      style={{ left, top: y - 8 }}
    >
      {children}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          {i.name}
        </li>
      ))}
    </ul>
  );
}

export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-[13px]">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-mono text-accent">Show as table</summary>
      <div className="max-h-72 overflow-auto border border-line">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-surface-2">
            <tr>{head.map((h) => <th key={h} className="px-3 py-2 text-left font-mono text-[12px] font-medium text-muted">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line-2">
                {r.map((c, j) => <td key={j} className="px-3 py-1.5 font-mono text-ink-2">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export interface BarDatum {
  label: string;
  values: number[];
  tip: ReactNode;
}

export function StackedBars({
  data,
  colors,
  height = 200,
  unit,
  labelEvery = 1,
  ariaLabel,
}: {
  data: BarDatum[];
  colors: string[];
  height?: number;
  unit: string;
  labelEvery?: number;
  ariaLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 40, padB = 24, padT = 22;
  const plotW = Math.max(10, width - padL);
  const plotH = height - padB - padT;
  const max = niceMax(Math.max(...data.map((d) => d.values.reduce((a, b) => a + b, 0)), 0));
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(3, Math.min(28, slot * 0.6));
  const ticks = [0, max / 2, max];
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <text x={0} y={11} fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace" aria-hidden="true">{unit}</text>
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2;
          let base = 0;
          const lastNonZero = d.values.reduce((acc, v, k) => (v > 0 ? k : acc), -1);
          return (
            <g key={d.label}>
              {d.values.map((v, k) => {
                if (v <= 0) return null;
                const top = y(base + v);
                const gap = base > 0 && y(base) - top > 4 ? 2 : 0; // 2px surface gap between stacked segments
                const bottom = y(base) - gap;
                base += v;
                const r = k === lastNonZero ? Math.min(4, barW / 2, Math.max(0, bottom - top)) : 0;
                return (
                  <path
                    key={k}
                    d={`M${cx - barW / 2},${bottom} V${top + r} Q${cx - barW / 2},${top} ${cx - barW / 2 + r},${top} H${cx + barW / 2 - r} Q${cx + barW / 2},${top} ${cx + barW / 2},${top + r} V${bottom} Z`}
                    fill={colors[k]}
                    opacity={hover === null || hover === i ? 1 : 0.45}
                  />
                );
              })}
              {i % labelEvery === 0 && (
                <text x={cx} y={height - 6} textAnchor="middle" fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
                  {d.label}
                </text>
              )}
              <rect
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                aria-label={d.label}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <Tooltip x={padL + slot * hover + slot / 2} y={y(data[hover].values.reduce((a, b) => a + b, 0))} width={width}>
          {data[hover].tip}
        </Tooltip>
      )}
    </div>
  );
}

export interface DailyPoint {
  date: string;
  value?: number;
  avg?: number;
}

export function DotsAndLine({
  data,
  unit,
  height = 180,
  ariaLabel,
  format = (v: number) => v.toFixed(0),
}: {
  data: DailyPoint[];
  unit: string;
  height?: number;
  ariaLabel: string;
  format?: (v: number) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 40, padB = 24, padT = 22;
  const plotW = Math.max(10, width - padL - 8);
  const plotH = height - padB - padT;
  const vals = data.flatMap((d) => [d.value, d.avg]).filter((v): v is number => typeof v === "number");
  if (!vals.length) return <p className="py-10 text-[14px] text-muted">No data for this range.</p>;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max(1, (hi - lo) * 0.1);
  lo = Math.floor(lo - pad);
  hi = Math.ceil(hi + pad);
  const x = (i: number) => padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => padT + plotH - ((v - lo) / (hi - lo)) * plotH;
  const ticks = [lo, Math.round((lo + hi) / 2), hi];

  let path = "";
  data.forEach((d, i) => {
    if (d.avg === undefined) return;
    const prev = i > 0 ? data[i - 1].avg : undefined;
    path += `${prev === undefined ? "M" : "L"}${x(i).toFixed(1)},${y(d.avg).toFixed(1)} `;
  });
  const labelIdx = [0, Math.floor(data.length / 2), data.length - 1];

  const onMove = (clientX: number, rectLeft: number) => {
    const px = clientX - rectLeft - padL;
    const i = Math.round((px / plotW) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const h = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        className="block"
        onMouseMove={(e) => onMove(e.clientX, e.currentTarget.getBoundingClientRect().left)}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke={GRID} />
            <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
              {t}
            </text>
          </g>
        ))}
        <text x={0} y={11} fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace" aria-hidden="true">{unit}</text>
        {data.map((d, i) =>
          d.value === undefined ? null : (
            <circle key={d.date} cx={x(i)} cy={y(d.value)} r={data.length > 120 ? 2 : 3} fill={SERIES.blueLight} />
          ),
        )}
        <path d={path} fill="none" stroke={SERIES.blue} strokeWidth={2} strokeLinejoin="round" />
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
            {data[i].date.slice(5)}
          </text>
        ))}
        {h && (
          <g>
            <line x1={x(hover!)} x2={x(hover!)} y1={padT} y2={padT + plotH} stroke="#16181d" strokeWidth={1} />
            {h.avg !== undefined && <circle cx={x(hover!)} cy={y(h.avg)} r={4} fill={SERIES.blue} stroke="#fff" strokeWidth={2} />}
          </g>
        )}
      </svg>
      {h && (
        <Tooltip x={x(hover!)} y={padT + 8} width={width}>
          <div className="font-mono text-[12px] text-muted">{h.date}</div>
          <div>Day: {h.value !== undefined ? `${format(h.value)} ${unit}` : "no reading"}</div>
          <div>7-day avg: {h.avg !== undefined ? `${format(h.avg)} ${unit}` : "–"}</div>
        </Tooltip>
      )}
    </div>
  );
}
