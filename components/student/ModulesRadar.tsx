import { RATING_MAX } from "@/lib/format";

interface Item {
  name: string;
  value: number | null;
}

/** Лепестковая диаграмма рейтингов модулей (шкала 0–90). Нужно минимум 3 модуля */
export function ModulesRadar({ items }: { items: Item[] }) {
  const n = items.length;
  const size = 300,
    c = size / 2,
    r = 100;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, k: number) =>
    `${c + Math.cos(angle(i)) * r * k},${c + Math.sin(angle(i)) * r * k}`;
  const shape = items
    .map((it, i) => pt(i, Math.min(1, (it.value ?? 0) / RATING_MAX)))
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto h-64 w-64"
      role="img"
      aria-label="Рейтинги модулей"
    >
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon
          key={k}
          points={items.map((_, i) => pt(i, k)).join(" ")}
          fill="none"
          stroke="#E8EAF2"
          strokeWidth="1"
        />
      ))}
      {items.map((_, i) => (
        <line
          key={i}
          x1={c}
          y1={c}
          x2={c + Math.cos(angle(i)) * r}
          y2={c + Math.sin(angle(i)) * r}
          stroke="#E8EAF2"
        />
      ))}
      <polygon
        points={shape}
        fill="#1F2A7A"
        fillOpacity="0.18"
        stroke="#1F2A7A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {items.map((it, i) => {
        const [x, y] = pt(i, Math.min(1, (it.value ?? 0) / RATING_MAX)).split(
          ",",
        );
        return <circle key={i} cx={x} cy={y} r="4" fill="#1F2A7A" />;
      })}
      {items.map((it, i) => {
        const x = c + Math.cos(angle(i)) * (r + 22),
          y = c + Math.sin(angle(i)) * (r + 22);
        const anchor =
          Math.abs(Math.cos(angle(i))) < 0.2
            ? "middle"
            : Math.cos(angle(i)) > 0
              ? "start"
              : "end";
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor={anchor}
            dominantBaseline="middle"
            fontSize="11"
            fill="#6B7194"
          >
            {it.name.length > 14 ? it.name.slice(0, 13) + "…" : it.name}
          </text>
        );
      })}
    </svg>
  );
}
