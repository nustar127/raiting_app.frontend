export interface Assignment {
  id: number;
  teacher_id: number;
  curriculum_id: number;
  period_id: number;
  curriculum: {
    id: number;
    course_number: number;
    semester_number: number;
    modules_count?: number;
    discipline: {
      id: number;
      name: string;
      code: string;
      department?: { id: number; short_name: string };
    };
    group: {
      id: number;
      name: string;
      current_course: number;
      students_count?: number;
    };
  };
  period: {
    id: number;
    name: string;
    academic_year: number;
    semester: number;
    status: "open" | "closed";
    start_date: string;
    end_date: string;
  };
}

export interface ModuleItem {
  id: number;
  name: string;
  order_number: number;
}

export interface StudentItem {
  id: number;
  full_name: string;
  record_book_number: string;
  status: string;
}

export interface WorkWeight {
  id: number;
  work_type_id: number;
  weight_value: number;
  deadline_date: string | null;
  work_type: { id: number; name: string; code: string };
}

export interface GradeItem {
  id: number;
  student_id: number;
  module_id: number;
  work_type_id: number;
  period_id: number;
  value: number;
  date_assigned: string;
  weeks_late: number;
  comments_count?: number;
}

export interface CommentItem {
  id: number;
  grade_id: number;
  teacher_id: number;
  comment_text: string;
  created_at: string;
  updated_at: string;
  teacher?: { id: number; full_name: string };
}

export interface BulkResult {
  saved: number;
  failed: number;
  errors?: { student_id: number; message: string }[];
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Сегодняшняя дата в формате YYYY-MM-DD (по местному времени) */
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function clampDate(date: string, min: string, max: string) {
  return date < min ? min : date > max ? max : date;
}

/** Возвращает текст ошибки или null */
export function validateGrade(value: string, weeks: string): string | null {
  const v = value.trim();
  const w = weeks.trim() === "" ? "0" : weeks.trim();
  if (v === "") return "Укажите оценку.";
  if (!/^\d+$/.test(v) || Number(v) > 10)
    return "Оценка — целое число от 0 до 10.";
  if (!/^\d+$/.test(w) || Number(w) > 52)
    return "Недель просрочки: целое число от 0 до 52.";
  return null;
}
