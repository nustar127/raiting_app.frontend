"use client";
import { AlertTriangle, Check, Circle, Eye, EyeOff, GraduationCap, KeyRound, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { FullScreenLoader } from "@/components/layout/RoleGuard";
import { Button } from "@/components/ui/Button";
import { FormField, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { roleHome } from "@/lib/nav";
import { cn } from "@/components/ui/cn";

type FieldErrors = Partial<Record<"current_password" | "new_password" | "new_password_confirmation", string>>;

function PasswordInput({ id, value, onChange, invalid, placeholder, autoComplete }: {
  id: string; value: string; onChange: (v: string) => void; invalid: boolean; placeholder: string; autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <Input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} invalid={invalid}
      placeholder={placeholder} autoComplete={autoComplete}
      right={<button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Скрыть пароль" : "Показать пароль"}
        className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-app">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>} />
  );
}

export default function ChangePasswordPage() {
  const { user, status, logout, dropSession } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (status === "anonymous") router.replace("/login"); }, [status, router]);

  // Требования к новому паролю (контракт: ≥ 8 символов, буквы, цифры, спецсимвол)
  const rules = useMemo(() => [
    { ok: next.length >= 8, text: "Не менее 8 символов" },
    { ok: /[A-Za-zА-Яа-яЁё]/.test(next), text: "Буквы" },
    { ok: /\d/.test(next), text: "Цифры" },
    { ok: /[^A-Za-zА-Яа-яЁё\d]/.test(next), text: "Специальный символ (например, ! или №)" },
    { ok: next.length > 0 && next === confirm, text: "Пароль и подтверждение совпадают" },
  ], [next, confirm]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: FieldErrors = {};
    if (!current) local.current_password = "Введите текущий пароль.";
    if (!next) local.new_password = "Введите новый пароль.";
    else if (!rules.slice(0, 4).every((r) => r.ok)) local.new_password = "Новый пароль не соответствует требованиям.";
    if (next && confirm !== next) local.new_password_confirmation = "Подтверждение не совпадает с новым паролем.";
    setErrors(local); setBanner(null);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: { current_password: current, new_password: next, new_password_confirmation: confirm },
      });
      // После смены пароля все токены инвалидированы — нужен повторный вход
      toast({ type: "success", title: "Пароль изменён", text: "Войдите с новым паролем." });
      dropSession();
      router.replace("/login?changed=1");
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors({
          current_password: err.fieldError("current_password"),
          new_password: err.fieldError("new_password"),
          new_password_confirmation: err.fieldError("new_password_confirmation"),
        });
      } else setBanner(err instanceof ApiError ? err.message : "Не удалось сменить пароль. Попробуйте ещё раз.");
      setLoading(false);
    }
  }

  if (status !== "authenticated" || !user) return <FullScreenLoader />;
  const forced = user.must_change_password;

  return (
    <div className="min-h-screen bg-app">
      <header className="flex h-[72px] items-center justify-between border-b border-line bg-white px-4 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-white"><GraduationCap className="h-6 w-6" /></span>
          <span className="text-xl font-extrabold tracking-tight text-primary">МРС БГУИР</span>
        </div>
        <Button variant="ghost" icon={LogOut} onClick={logout}>Выйти</Button>
      </header>

      <main className="mx-auto w-full max-w-[520px] px-4 py-12">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">Смена пароля</h1>
        <p className="mt-1.5 text-base text-ink-soft">{user.full_name}</p>

        {forced && (
          <div role="status" className="mt-6 flex items-start gap-2.5 rounded-ctl border border-[#F6DDB0] bg-warning-bg px-4 py-3 text-sm text-warning-fg">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />Вы вошли с временным паролем. Задайте новый пароль, чтобы продолжить работу.
          </div>
        )}
        {banner && (
          <div role="alert" className="mt-6 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg">{banner}</div>
        )}

        <form onSubmit={submit} noValidate className="mt-6 space-y-5 rounded-card border border-line bg-white p-6 shadow-card">
          <FormField label={forced ? "Временный пароль" : "Текущий пароль"} htmlFor="current" error={errors.current_password}>
            <PasswordInput id="current" value={current} onChange={setCurrent} invalid={!!errors.current_password}
              placeholder={forced ? "Пароль, выданный администратором" : "Введите текущий пароль"} autoComplete="current-password" />
          </FormField>
          <FormField label="Новый пароль" htmlFor="new" error={errors.new_password}>
            <PasswordInput id="new" value={next} onChange={setNext} invalid={!!errors.new_password} placeholder="Придумайте новый пароль" autoComplete="new-password" />
          </FormField>
          <FormField label="Подтверждение пароля" htmlFor="confirm" error={errors.new_password_confirmation}>
            <PasswordInput id="confirm" value={confirm} onChange={setConfirm} invalid={!!errors.new_password_confirmation} placeholder="Повторите новый пароль" autoComplete="new-password" />
          </FormField>

          <ul className="space-y-1.5 rounded-ctl bg-app p-4" aria-label="Требования к паролю">
            {rules.map((r) => (
              <li key={r.text} className={cn("flex items-center gap-2 text-[13px]", r.ok ? "text-success-fg" : "text-ink-soft")}>
                {r.ok ? <Check className="h-4 w-4" strokeWidth={3} /> : <Circle className="h-4 w-4" />}{r.text}
              </li>
            ))}
          </ul>

          <div className="flex gap-3">
            {!forced && <Button type="button" variant="outline" className="flex-1" onClick={() => router.replace(roleHome(user.role.code))}>Отмена</Button>}
            <Button type="submit" icon={KeyRound} loading={loading} className="flex-1">Сменить пароль</Button>
          </div>
          <p className="text-center text-[13px] text-ink-soft">После смены пароля потребуется войти заново.</p>
        </form>
      </main>
    </div>
  );
}
