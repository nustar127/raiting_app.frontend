import { Loader2, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Variant = "primary" | "outline" | "ghost" | "danger";
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  icon?: LucideIcon;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-card",
  outline: "bg-white text-ink border border-line hover:bg-app shadow-card",
  ghost: "bg-transparent text-ink-soft hover:bg-primary-soft hover:text-primary",
  danger: "bg-danger text-white hover:bg-[#a30d26] shadow-card",
};

export function Button({ variant = "primary", size = "md", icon: Icon, loading, className, children, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-ctl font-semibold transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-55",
        size === "md" ? "h-10 px-4 text-sm" : "h-8 px-3 text-[13px]",
        variants[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}
