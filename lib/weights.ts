export type WeightLevel = "discipline" | "module" | "work";

export interface Weight {
  id: number;
  period_id: number;
  curriculum_id: number;
  level: WeightLevel;
  module_id: number | null;
  work_type_id: number | null;
  weight_value: number;
  deadline_date: string | null;
  approved_by: number | null;
  approved_at: string | null;
  is_approved: boolean;
  module?: { id: number; name: string; order_number: number } | null;
  work_type?: { id: number; name: string; code: string } | null;
}

/** Сумма весов с округлением до тысячных (защита от 0.1 + 0.2) */
export const sumWeights = (list: Weight[]) =>
  Math.round(list.reduce((s, w) => s + Number(w.weight_value), 0) * 1000) /
  1000;

export const isUnit = (sum: number) => Math.abs(sum - 1) < 0.0005;

/** 0.6 → «0.6», 0.25 → «0.25» */
export const fmtWeight = (v: number) => String(Number(Number(v).toFixed(3)));

/** Принимает «0,6» и «0.6», иначе null */
export function parseWeight(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
