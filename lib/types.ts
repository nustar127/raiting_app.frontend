// Типы строго по API-контракту (snake_case)

export type RoleCode = "admin" | "dean" | "teacher" | "student";

export interface Role {
  code: RoleCode;
  name: string;
}

export interface User {
  id: number;
  login: string;
  last_name: string;
  first_name: string;
  middle_name: string | null;
  full_name: string;
  role: Role;
  is_blocked: boolean;
  must_change_password: boolean;
  created_at: string;
  // ⚠ Нет в текущем контракте (запрошено у бэка): id профиля, факультет, группа, кафедра
  profile?: {
    student_id?: number;
    teacher_id?: number;
    faculty_id?: number;
    group?: { id: number; name: string; current_course: number };
    department?: { id: number; short_name: string };
  };
}

export interface LoginResponse {
  token: string;
  token_type: "Bearer";
  user: User;
  must_change_password: boolean;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
  path?: string;
}

export interface Paginated<T> {
  data: T[];
  links: { first: string | null; last: string | null; prev: string | null; next: string | null };
  meta: PaginationMeta;
}

export interface Faculty { id: number; name: string; short_name: string }
export interface Department { id: number; faculty_id: number; name: string; short_name: string }
export interface Group { id: number; faculty_id: number; name: string; enrollment_year: number; current_course: number }
export interface Discipline { id: number; department_id: number; name: string; code: string }

export interface Period {
  id: number;
  faculty_id: number;
  name: string;
  academic_year: number;
  semester: number;
  start_date: string;
  end_date: string;
  status: "open" | "closed";
}

export interface ValidationErrors { [field: string]: string[] }
