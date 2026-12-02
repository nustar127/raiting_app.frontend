"use client";
import { useState } from "react";
import { RATING_MAX } from "@/lib/format";

const MONO = "JetBrains Mono Variable, monospace";

/** Столбчатая диаграмма: число студентов по диапазонам рейтинга */
export function Histogram({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  const W = 520,
    H = 280,
    L = 36,
    R = 12,
    T = 24,
    B = 44;
  const iw = W - L - R,
    ih = H - T - B;
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = Math.ceil(max / 5) * 5 || 5;
  const slot = iw / data.length;
  const bw = Math.min(56, slot * 0.6);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Распределение студентов по рейтингу"
    >
      {[0, 0.5, 1].map((k) => {
        const y = T + ih - k * ih;
        return (
          <g key={k}>
            <line
              x1={L}
              x2={W - R}
              y1={y}
              y2={y}
              stroke="#E8EAF2"
              strokeDasharray={k === 0 ? undefined : "4 4"}
            />
            <text
              x={L - 8}
              y={y}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="11"
              fill="#6B7194"
              fontFamily={MONO}
            >
              {Math.round(top * k)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const h = (d.value / top) * ih;
        const x = L + i * slot + (slot - bw) / 2;
        return (
          <g key={d.label}>
            <rect
              x={x}
              y={T + ih - h}
              width={bw}
              height={Math.max(h, d.value ? 2 : 0)}
              rx="6"
              fill="#1F2A7A"
            />
            <text
              x={x + bw / 2}
              y={T + ih - h - 8}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#0F1535"
              fontFamily={MONO}
            >
              {d.value}
            </text>
            <text
              x={x + bw / 2}
              y={H - 18}
              textAnchor="middle"
              fontSize="12"
              fill="#6B7194"
              fontFamily={MONO}
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Линия по периодам, ось Y — 0…90, пустые значения разрывают линию */
export function TrendChart({
  points,
}: {
  points: { label: string; value: number | null }[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 520,
    H = 280,
    L = 40,
    R = 20,
    T = 20,
    B = 52;
  const iw = W - L - R,
    ih = H - T - B;
  const x = (i: number) =>
    points.length === 1 ? L + iw / 2 : L + (i * iw) / (points.length - 1);
  const y = (v: number) => T + ih - (v / RATING_MAX) * ih;
  const segs: string[] = [];
  let cur: string[] = [];
  points.forEach((p, i) => {
    if (p.value === null) {
      if (cur.length > 1) segs.push(cur.join(" "));
      cur = [];
    } else cur.push(`${x(i)},${y(p.value)}`);
  });
  if (cur.length > 1) segs.push(cur.join(" "));
  const h = hover !== null ? points[hover] : null;
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Динамика среднего рейтинга"
      >
        {[0, 30, 60, 90].map((t) => (
          <g key={t}>
            <line
              x1={L}
              x2={W - R}
              y1={y(t)}
              y2={y(t)}
              stroke="#E8EAF2"
              strokeDasharray={t === 0 ? undefined : "4 4"}
            />
            <text
              x={L - 8}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="11"
              fill="#6B7194"
              fontFamily={MONO}
            >
              {t}
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 18}
            textAnchor="middle"
            fontSize="11"
            fill="#6B7194"
          >
            {p.label.length > 16 ? p.label.slice(0, 15) + "…" : p.label}
          </text>
        ))}
        {segs.map((s, i) => (
          <polyline
            key={i}
            points={s}
            fill="none"
            stroke="#1F2A7A"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {points.map(
          (p, i) =>
            p.value !== null && (
              <g key={i}>
                <circle
                  cx={x(i)}
                  cy={y(p.value)}
                  r={hover === i ? 7 : 5}
                  fill="#fff"
                  stroke="#1F2A7A"
                  strokeWidth="3"
                />
                <circle
                  cx={x(i)}
                  cy={y(p.value)}
                  r="18"
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${p.label}: ${p.value}`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                />
              </g>
            ),
        )}
      </svg>
      {h && h.value !== null && hover !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-card border border-line bg-white px-3 py-2 shadow-pop"
          style={{
            left: `${(x(hover) / W) * 100}%`,
            top: `${(y(h.value) / H) * 100}%`,
            marginTop: -12,
          }}
        >
          <p className="whitespace-nowrap text-[13px] font-semibold text-ink">
            {h.label}
          </p>
          <p className="font-mono text-sm text-primary">
            {h.value.toFixed(1)}{" "}
            <span className="text-ink-faint">/ {RATING_MAX}</span>
          </p>
        </div>
      )}
    </div>
  );
}

/** Кольцевая диаграмма */
export function Donut({
  parts,
}: {
  parts: { label: string; value: number; color: string }[];
}) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const r = 62,
    c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <svg
        viewBox="0 0 160 160"
        className="h-44 w-44"
        role="img"
        aria-label="Допущены и не допущены"
      >
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="#E9ECF5"
          strokeWidth="22"
        />
        {total > 0 &&
          parts.map((p) => {
            const len = (p.value / total) * c;
            const el = (
              <circle
                key={p.label}
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke={p.color}
                strokeWidth="22"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 80 80)"
              />
            );
            offset += len;
            return el;
          })}
        <text
          x="80"
          y="76"
          textAnchor="middle"
          fontSize="26"
          fontWeight="700"
          fill="#0F1535"
          fontFamily={MONO}
        >
          {total}
        </text>
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#6B7194">
          студентов
        </text>
      </svg>
      <ul className="space-y-3 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-3">
            <span
              className="h-3 w-3 rounded-full"
              style={{ background: p.color }}
            />
            <span className="text-ink-soft">{p.label}</span>
            <b className="font-mono text-ink">{p.value}</b>
            {total > 0 && (
              <span className="font-mono text-xs text-ink-faint">
                {Math.round((p.value / total) * 100)}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Горизонтальные полосы со средним рейтингом (0…90) */
export function HBars({
  items,
}: {
  items: {
    id: number | string;
    label: string;
    value: number | null;
    hint?: string;
  }[];
}) {
  return (
    <div className="space-y-4">
      {items.map((it) => (
        <div key={it.id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span
              className="min-w-0 truncate font-medium text-ink"
              title={it.label}
            >
              {it.label}
            </span>
            <span className="shrink-0 font-mono text-[13px] text-ink">
              {it.value === null ? "—" : it.value.toFixed(1)}
              {it.hint && (
                <span className="ml-2 text-ink-faint">{it.hint}</span>
              )}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#E9ECF5]">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, ((it.value ?? 0) / RATING_MAX) * 100)}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
