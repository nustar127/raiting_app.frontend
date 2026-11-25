import type { ValidationErrors } from "./types";
import { mockRequest } from "./mock/handler";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

const TOKEN_KEY = "mrs_token";

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    try { return window.localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token: string) {
    try { window.localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
  },
  clear() {
    try { window.localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

export class ApiError extends Error {
  status: number;
  errors?: ValidationErrors;
  code?: string;
  constructor(status: number, message: string, errors?: ValidationErrors, code?: string) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
  /** Первая ошибка по полю */
  fieldError(field: string): string | undefined {
    return this.errors?.[field]?.[0];
  }
}

// Обработчики глобальных кодов (регистрирует AuthProvider)
interface Handlers { onUnauthorized?: () => void; onPasswordChangeRequired?: () => void }
let handlers: Handlers = {};
export function registerApiHandlers(h: Handlers) { handlers = h; }

const DEFAULT_MESSAGES: Record<number, string> = {
  0: "Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.",
  401: "Требуется вход в систему.",
  403: "Недостаточно прав для выполнения операции.",
  404: "Ресурс не найден.",
  409: "Операция невозможна из-за конфликта данных.",
  422: "Проверьте правильность заполнения полей.",
  423: "Требуется смена временного пароля.",
  429: "Слишком много попыток. Повторите через минуту.",
  500: "Ошибка сервера. Попробуйте позже.",
};

const ENGLISH_MESSAGES: Record<string, number> = {
  "The given data was invalid.": 422,
  "Unauthenticated.": 401,
  "Server Error": 500,
};

function normalizeMessage(status: number, message?: string): string {
  if (!message) return DEFAULT_MESSAGES[status] ?? DEFAULT_MESSAGES[500];
  const mapped = ENGLISH_MESSAGES[message];
  return mapped ? DEFAULT_MESSAGES[mapped] : message;
}

export type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  form?: FormData;
  /** Не вызывать глобальный редирект по 401 (для формы входа) */
  silent401?: boolean;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_URL.replace(/\/$/, "") + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

function handleFailure(err: ApiError, opts: RequestOptions) {
  if (err.status === 401 && !opts.silent401) {
    tokenStore.clear();
    handlers.onUnauthorized?.();
  }
  if (err.status === 423 && err.code === "password_change_required") {
    handlers.onPasswordChangeRequired?.();
  }
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const token = tokenStore.get();

  if (USE_MOCK) {
    try {
      return (await mockRequest(method, path, { body: opts.body, query: opts.query, token })) as T;
    } catch (e) {
      if (e instanceof ApiError) handleFailure(e, opts);
      throw e;
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form; // multipart: браузер сам выставит Content-Type
  else if (opts.body !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.body); }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), { method, headers, body });
  } catch {
    throw new ApiError(0, DEFAULT_MESSAGES[0]);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new ApiError(res.status, normalizeMessage(res.status, data?.message), data?.errors, data?.code);
    handleFailure(err, opts);
    throw err;
  }
  return data as T;
}

/** Скачивание файла (экспорт отчётов, шаблоны импорта): blob → <a download> */
export async function downloadFile(path: string, query: Query, filename: string) {
  if (USE_MOCK) throw new ApiError(0, "Экспорт доступен только при подключённом бэкенде.");
  const token = tokenStore.get();
  const headers: Record<string, string> = { Accept: "*/*" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try { res = await fetch(buildUrl(path, query), { headers }); }
  catch { throw new ApiError(0, DEFAULT_MESSAGES[0]); }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, normalizeMessage(res.status, data?.message), data?.errors, data?.code);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
