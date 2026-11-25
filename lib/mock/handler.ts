import { ApiError, type Query } from "../api";
import type { LoginResponse, RoleCode, User } from "../types";
import { ROLE_NAMES } from "../format";

/* ───────── Мок-пользователи (формат ответа — как в контракте) ───────── */

interface MockAccount {
  id: number; login: string; password: string;
  last_name: string; first_name: string; middle_name: string | null;
  role: RoleCode; is_blocked?: boolean; temp?: boolean;
}

export const MOCK_ACCOUNTS: MockAccount[] = [
  { id: 1, login: "admin", password: "Admin123!", last_name: "Коростелёва", first_name: "Юлия", middle_name: "Александровна", role: "admin" },
  { id: 2, login: "sidorova_aa", password: "Dean123!", last_name: "Сидорова", first_name: "Анна", middle_name: "Александровна", role: "dean" },
  { id: 3, login: "ivanov_ii", password: "Teacher123!", last_name: "Иванов", first_name: "Иван", middle_name: "Иванович", role: "teacher" },
  { id: 4, login: "100001", password: "Student123!", last_name: "Сидорова", first_name: "Ксения", middle_name: "Павловна", role: "student" },
  { id: 5, login: "newuser", password: "Temp1234!", last_name: "Косарева", first_name: "Елена", middle_name: "Михайловна", role: "teacher", temp: true },
  { id: 6, login: "blocked", password: "Blocked123!", last_name: "Петров", first_name: "Алексей", middle_name: "Сергеевич", role: "student", is_blocked: true },
];

const PW_KEY = "mrs_mock_passwords"; // { login: newPassword } — сохраняем смену пароля между перезагрузками

function loadPasswords(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(PW_KEY) ?? "{}"); } catch { return {}; }
}
function currentPassword(a: MockAccount) { return loadPasswords()[a.login] ?? a.password; }
function mustChange(a: MockAccount) { return !!a.temp && !(a.login in loadPasswords()); }

function toUser(a: MockAccount): User {
  const full = [a.last_name, a.first_name, a.middle_name].filter(Boolean).join(" ");
  return {
    id: a.id, login: a.login, last_name: a.last_name, first_name: a.first_name, middle_name: a.middle_name,
    full_name: full, role: { code: a.role, name: ROLE_NAMES[a.role] },
    is_blocked: !!a.is_blocked, must_change_password: mustChange(a), created_at: "2026-01-01T00:00:00+03:00",
  };
}

/* ───────── Ограничение попыток входа: 10 в минуту ───────── */
const attempts: number[] = [];

function validation(errors: Record<string, string[]>) {
  return new ApiError(422, "Проверьте правильность заполнения полей.", errors);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function accountByToken(token: string | null): MockAccount | null {
  if (!token?.startsWith("mock-")) return null;
  return MOCK_ACCOUNTS.find((a) => a.login === token.slice(5)) ?? null;
}

const PASSWORD_ALLOWED_WHEN_LOCKED = new Set(["/auth/change-password", "/auth/me", "/auth/logout"]);

export async function mockRequest(
  method: string,
  path: string,
  ctx: { body?: unknown; query?: Query; token: string | null },
): Promise<unknown> {
  await sleep(350);
  const body = (ctx.body ?? {}) as Record<string, string>;

  if (method === "GET" && path === "/health") return { status: "ok", timestamp: new Date().toISOString() };

  /* POST /auth/login */
  if (method === "POST" && path === "/auth/login") {
    const now = Date.now();
    while (attempts.length && now - attempts[0] > 60_000) attempts.shift();
    if (attempts.length >= 10) throw new ApiError(429, "Слишком много попыток. Повторите через минуту.");
    attempts.push(now);

    const acc = MOCK_ACCOUNTS.find((a) => a.login === (body.login ?? "").trim());
    if (!acc || currentPassword(acc) !== body.password) {
      throw validation({ login: ["Неверный логин или пароль."] });
    }
    if (acc.is_blocked) {
      throw validation({ login: ["Учётная запись заблокирована. Обратитесь к администратору."] });
    }
    const res: LoginResponse = {
      token: `mock-${acc.login}`, token_type: "Bearer", user: toUser(acc), must_change_password: mustChange(acc),
    };
    return res;
  }

  /* Всё остальное — только с токеном */
  const acc = accountByToken(ctx.token);
  if (!acc) throw new ApiError(401, "Требуется вход в систему.");
  if (mustChange(acc) && !PASSWORD_ALLOWED_WHEN_LOCKED.has(path)) {
    throw new ApiError(423, "Требуется смена временного пароля.", undefined, "password_change_required");
  }

  if (method === "GET" && path === "/auth/me") return { user: toUser(acc) };
  if (method === "POST" && path === "/auth/logout") return { message: "Выход выполнен." };

  /* POST /auth/change-password */
  if (method === "POST" && path === "/auth/change-password") {
    const errors: Record<string, string[]> = {};
    const next = body.new_password ?? "";
    if (!body.current_password) errors.current_password = ["Введите текущий пароль."];
    else if (body.current_password !== currentPassword(acc)) errors.current_password = ["Текущий пароль указан неверно."];
    if (next.length < 8) errors.new_password = ["Пароль должен содержать не менее 8 символов."];
    else if (!/[A-Za-zА-Яа-яЁё]/.test(next) || !/\d/.test(next) || !/[^A-Za-zА-Яа-яЁё\d]/.test(next))
      errors.new_password = ["Пароль должен содержать буквы, цифры и специальный символ."];
    else if (next === body.current_password) errors.new_password = ["Новый пароль должен отличаться от текущего."];
    if (body.new_password_confirmation !== next) errors.new_password_confirmation = ["Подтверждение не совпадает с новым паролем."];
    if (Object.keys(errors).length) throw validation(errors);

    const all = loadPasswords();
    all[acc.login] = next;
    localStorage.setItem(PW_KEY, JSON.stringify(all));
    return { message: "Пароль изменён. Выполните повторный вход." };
  }

  throw new ApiError(404, "Ресурс не найден.");
}
