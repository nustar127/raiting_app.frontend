import type { Role, RoleCode } from "./types";

export interface UserRow {
  id: number;
  login: string;
  last_name: string;
  first_name: string;
  middle_name: string | null;
  full_name: string;
  role: Role;
  is_blocked: boolean;
  must_change_password: boolean;
  subtitle: string | null;
  profile_id: number | null;
  created_at: string;
}

export interface Credentials {
  login: string;
  temporary_password: string;
}

export interface ImportResult {
  saved: number;
  failed: number;
  status: "success" | "partial" | "failed";
  errors: { row: number; field: string | null; message: string }[];
  created: { row: number; login: string; temporary_password: string; full_name: string; role: string }[];
}

export const ROLE_OPTIONS: { value: RoleCode; label: string }[] = [
  { value: "admin", label: "Администратор" },
  { value: "dean", label: "Сотрудник деканата" },
  { value: "teacher", label: "Преподаватель" },
  { value: "student", label: "Студент" },
];

export const STUDENT_STATUSES = [
  { value: "active", label: "Обучается" },
  { value: "academic_leave", label: "Академический отпуск" },
  { value: "expelled", label: "Отчислен" },
];

/** CSV с учётными данными (разделитель «;», BOM для Excel) */
export function downloadCredentialsCsv(
  rows: { full_name: string; role: string; login: string; temporary_password: string }[],
  filename = "uchetnye-dannye.csv",
) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["ФИО", "Роль", "Логин", "Временный пароль"].map(esc).join(";"),
    ...rows.map((r) => [r.full_name, r.role, r.login, r.temporary_password].map(esc).join(";")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}