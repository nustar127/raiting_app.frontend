"use client";
import { AlertCircle, CheckCircle2, Eye, EyeOff, GraduationCap, LogIn, Lock, User as UserIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { FullScreenLoader } from "@/components/layout/RoleGuard";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Field";
import { ApiError, USE_MOCK } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { roleHome } from "@/lib/nav";
import { MOCK_ACCOUNTS } from "@/lib/mock/handler";
import { ROLE_NAMES } from "@/lib/format";

const DEMO: { label: string; login: string }[] = [
  { label: ROLE_NAMES.admin, login: "admin" },
  { label: ROLE_NAMES.dean, login: "sidorova_aa" },
  { label: ROLE_NAMES.teacher, login: "ivanov_ii" },
  { label: ROLE_NAMES.student, login: "100001" },
  { label: "Первый вход (временный пароль)", login: "newuser" },
  { label: "Заблокированная запись", login: "blocked" },
];

export function LoginForm() {
  const { user, status, login } = useAuth();
  const router = useRouter();
  const changed = useSearchParams().get("changed") === "1";

  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ login?: string; password?: string }>({});
  const [banner, setBanner] = useState<string | null>(null);

  // Уже вошли — сразу на стартовый экран роли
  useEffect(() => {
    if (user) router.replace(user.must_change_password ? "/change-password" : roleHome(user.role.code));
  }, [user, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!loginValue.trim()) next.login = "Введите логин.";
    if (!password) next.password = "Введите пароль.";
    setErrors(next); setBanner(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await login(loginValue.trim(), password);
      router.replace(res.must_change_password ? "/change-password" : roleHome(res.user.role.code));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors({ login: err.fieldError("login"), password: err.fieldError("password") });
        if (!err.errors) setBanner(err.message);
      } else if (err instanceof ApiError) {
        setBanner(err.status === 429 ? "Слишком много попыток входа. Подождите минуту и повторите." : err.message);
      } else setBanner("Не удалось выполнить вход. Попробуйте ещё раз.");
      setLoading(false);
    }
  }

  if (status === "loading" || user) return <FullScreenLoader />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(420px,5fr)_7fr]">
      {/* Левая панель */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-primary"><GraduationCap className="h-6 w-6" /></span>
          <span className="text-xl font-extrabold tracking-tight">МРС БГУИР</span>
        </div>
        <div className="max-w-md">
          <h2 className="text-[34px] font-bold leading-tight tracking-tight">Рейтинг студентов без ручных расчётов</h2>
          <p className="mt-4 text-base leading-relaxed text-white/75">
            Оценки, модульные и итоговые рейтинги, места в группе, на курсе и на факультете — в одной системе. Расчёт идёт по формулам модульно-рейтинговой системы БГУИР, максимум — 90 баллов.
          </p>
          <ul className="mt-8 space-y-3 text-[15px] text-white/90">
            {["Преподаватель вносит оценки по модулям и видам работ", "Деканат открывает периоды и формирует отчёты", "Студент видит свой рейтинг и своё место"].map((t) => (
              <li key={t} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-white/60" />{t}</li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-white/50">Учреждение образования «Белорусский государственный университет информатики и радиоэлектроники»</p>
      </aside>

      {/* Форма */}
      <main className="grid place-items-center bg-app px-6 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-white"><GraduationCap className="h-6 w-6" /></span>
            <span className="text-xl font-extrabold tracking-tight text-primary">МРС БГУИР</span>
          </div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">Вход в систему</h1>
          <p className="mt-1.5 text-base text-ink-soft">Введите логин и пароль, выданные администратором</p>

          {changed && !banner && (
            <div role="status" className="mt-6 flex items-start gap-2.5 rounded-ctl border border-[#BFE8D1] bg-success-bg px-4 py-3 text-sm text-success-fg">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />Пароль изменён. Войдите с новым паролем.
            </div>
          )}
          {banner && (
            <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{banner}
            </div>
          )}

          <form onSubmit={submit} noValidate className="mt-6 space-y-5 rounded-card border border-line bg-white p-6 shadow-card">
            <FormField label="Логин" htmlFor="login" error={errors.login}>
              <Input id="login" icon={UserIcon} mono autoFocus autoComplete="username" placeholder="Введите логин"
                value={loginValue} onChange={(e) => setLoginValue(e.target.value)} invalid={!!errors.login} />
            </FormField>
            <FormField label="Пароль" htmlFor="password" error={errors.password}>
              <Input id="password" icon={Lock} type={show ? "text" : "password"} autoComplete="current-password" placeholder="Введите пароль"
                value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password}
                right={<button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Скрыть пароль" : "Показать пароль"}
                  className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-app">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>} />
            </FormField>
            <Button type="submit" icon={LogIn} loading={loading} className="w-full">Войти</Button>
          </form>

          {USE_MOCK && (
            <div className="mt-6 rounded-card border border-dashed border-[#CBD0E4] p-4">
              <p className="text-[13px] font-semibold text-ink">Демо-режим: тестовые учётные записи</p>
              <p className="mt-0.5 text-[13px] text-ink-soft">Нажмите, чтобы подставить логин и пароль. Бэкенд не нужен.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DEMO.map((d) => {
                  const acc = MOCK_ACCOUNTS.find((a) => a.login === d.login)!;
                  return (
                    <button key={d.login} type="button" onClick={() => { setLoginValue(acc.login); setPassword(acc.password); setErrors({}); setBanner(null); }}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-ink-soft hover:border-primary hover:text-primary">{d.label}</button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
