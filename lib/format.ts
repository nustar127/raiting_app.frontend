import type { RoleCode } from "./types";

/** Оценки — по десятибалльной шкале (0–10). */
export const GRADE_MAX = 10;
/**
 * Рейтинги (МР, ИР, совокупный) — максимум 90 баллов:
 * МР = (Σ Оᵢ·Вᵢ / Σ Вᵢ) × 9, ИР — средневзвешенное МР, совокупный — среднее ИР.
 */
export const RATING_MAX = 90;
export const RATING_MULTIPLIER = 9;

export const ROLE_NAMES: Record<RoleCode, string> = {
  admin: "Администратор",
  dean: "Сотрудник деканата",
  teacher: "Преподаватель",
  student: "Студент",
};

/** «81.9» — один знак после запятой; null → «—» */
export function formatRating(v: number | null | undefined): string {
  return v == null ? "—" : v.toFixed(1);
}

/** Доля от максимума для прогресс-баров (0–100 %) */
export function ratingPercent(v: number | null | undefined): number {
  if (v == null) return 0;
  return Math.max(0, Math.min(100, (v / RATING_MAX) * 100));
}

/** ISO → ДД.ММ.ГГГГ */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** «Коростелёва Юлия Александровна» → «КЮ» */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** «Показано 4 из 1 248 записей» */
export function formatNumber(n: number): string {
  return new Intl.NumberFormat("ru-RU").format(n);
}
