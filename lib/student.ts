import { useAuth } from "./auth";

export interface Place {
  rank: number | null;
  total: number;
}

export interface StudentDiscipline {
  curriculum_id: number;
  discipline_name: string;
  discipline_code: string;
  final_rating: number | null;
  is_admitted: boolean;
  teacher_full_name?: string | null;
  course_number?: number;
  semester_number?: number;
}

export interface StudentCard {
  student: {
    id: number;
    full_name: string;
    record_book_number: string;
    group: { id: number; name: string; current_course: number } | null;
  };
  period: {
    id: number;
    name: string;
    academic_year: number;
    semester: number;
    status: "open" | "closed";
  };
  cumulative_rating: number | null;
  disciplines_count: number;
  is_admitted_anywhere: boolean;
  places: { group: Place; course: Place; faculty: Place };
  disciplines: StudentDiscipline[];
}

export interface GradeComment {
  id: number;
  comment_text: string;
  created_at: string;
  teacher?: { id: number; full_name: string };
}

export interface WorkGrade {
  work_type: { id: number; name: string; code: string };
  weight_value: number;
  deadline_date: string | null;
  grade: {
    id: number;
    value: number;
    date_assigned: string;
    weeks_late: number;
    comments: GradeComment[];
  } | null;
}

export interface DisciplineDetail {
  student: { id: number; full_name: string; record_book_number: string };
  period: { id: number; name: string; status: "open" | "closed" };
  curriculum: {
    id: number;
    course_number: number;
    semester_number: number;
    discipline: { id: number; name: string; code: string };
  };
  teacher: { id: number; full_name: string } | null;
  final_rating: number | null;
  is_admitted: boolean;
  modules: {
    module_id: number;
    name: string;
    order_number: number;
    weight_value: number | null;
    module_rating: number | null;
    works: WorkGrade[];
  }[];
}

/** id студента из профиля текущего пользователя (/auth/me) */
export function useStudentId(): number | null {
  const { user } = useAuth();
  return user?.profile?.type === "student" ? user.profile.student_id : null;
}

type PlaceLike = { rank?: number | null; total?: number } | null | undefined;

export function safePlace(p: PlaceLike): Place {
  return { rank: p?.rank ?? null, total: p?.total ?? 0 };
}

/** Любые пропуски в places превращает в «места нет» (rank: null) */
export function safePlaces(
  p:
    | { group?: PlaceLike; course?: PlaceLike; faculty?: PlaceLike }
    | null
    | undefined,
): { group: Place; course: Place; faculty: Place } {
  return {
    group: safePlace(p?.group),
    course: safePlace(p?.course),
    faculty: safePlace(p?.faculty),
  };
}
