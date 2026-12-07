import { formatRating, RATING_MAX, ratingPercent } from "@/lib/format";
import { ProgressBar } from "./Skeleton";

/** Рейтинг «81.9 / 90» с полоской. Ноль и недопуск — красным */
export function RatingBar({
  value,
  admitted = true,
  width = "w-40",
}: {
  value: number | null;
  admitted?: boolean;
  width?: string;
}) {
  if (value === null) return <span className="text-ink-faint">—</span>;
  const bad = value === 0 || !admitted;
  return (
    <div className={width}>
      <span
        className={`font-mono text-sm font-semibold ${bad ? "text-danger" : "text-ink"}`}
      >
        {formatRating(value)}
      </span>
      <span className="font-mono text-xs text-ink-faint"> / {RATING_MAX}</span>
      <ProgressBar
        value={ratingPercent(value)}
        tone={bad ? "danger" : "primary"}
        className="mt-1.5"
      />
    </div>
  );
}
