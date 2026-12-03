import { downloadFile, type Query } from "./api";
import type { Place } from "./student";
import type { Period } from "./types";

export type ReportType = "rating-list" | "student-card" | "period-summary";
export type ExportFormat = "csv" | "xlsx" | "pdf";

export const EXPORT_FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "csv", label: "CSV" },
  { id: "xlsx", label: "Excel (XLSX)" },
  { id: "pdf", label: "PDF" },
];

export interface ReportPeriod {
  id: number;
  name: string;
  academic_year: number;
  semester: number;
}

export interface RatingListReport {
  generated_at: string;
  period: ReportPeriod;
  items: {
    rank: number | null;
    student_id: number;
    record_book_number: string;
    full_name: string;
    group_id: number;
    group_name: string;
    cumulative_value: number | null;
    disciplines_count: number;
  }[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
}

export interface StudentCardReport {
  generated_at: string;
  period: ReportPeriod;
  student: {
    id: number;
    full_name: string;
    record_book_number: string;
    group: { id: number; name: string; current_course: number } | null;
    faculty: { id: number; short_name: string } | null;
  };
  cumulative_rating: number | null;
  disciplines_count: number;
  places: { group: Place; course: Place; faculty: Place };
  disciplines: {
    curriculum_id: number;
    discipline_name: string;
    discipline_code: string;
    final_rating: number | null;
    is_admitted: boolean;
    modules: {
      module_id: number;
      module_name: string;
      order_number: number;
      module_rating: number | null;
    }[];
  }[];
  grades: {
    id: number;
    module_name: string;
    work_type_name: string;
    value: number;
    weeks_late: number;
    date_assigned: string;
    teacher_full_name: string;
  }[];
}

export interface PeriodSummaryReport {
  generated_at: string;
  period: ReportPeriod;
  totals: {
    students_count: number;
    avg_rating: number | null;
    max_rating: number | null;
    min_rating: number | null;
  };
  distribution: Record<string, number>;
  groups: {
    group_id: number;
    group_name: string;
    students_count: number;
    avg_rating: number | null;
  }[];
  disciplines: {
    discipline_id: number;
    discipline_name: string;
    discipline_code: string;
    students_count: number;
    avg_rating: number | null;
  }[];
}

/** Новые периоды — первыми */
export const sortPeriods = (list: Period[]) =>
  [...list].sort((a, b) => b.start_date.localeCompare(a.start_date));

/** Открытый период, иначе самый свежий */
export function defaultPeriodId(list: Period[]): string {
  const p = list.find((x) => x.status === "open") ?? list[0];
  return p ? String(p.id) : "";
}

/** «28.11.2026 14:05» */
export function formatDateTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "—";
  return d
    .toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", "");
}

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

/** Скачивание файла отчёта: GET /reports/{type}/export?format=… */
export function exportReport(
  type: ReportType,
  params: Query,
  format: ExportFormat,
) {
  return downloadFile(
    `/reports/${type}/export`,
    { ...params, format },
    `${type}_${stamp()}.${format}`,
  );
}
