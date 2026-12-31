import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export type ButtonVariant =
  | "primary"
  | "brand"
  | "lime"
  | "secondary"
  | "ghost"
  | "danger"
  | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-ink-900 text-white shadow-[0_14px_30px_-14px_rgba(13,16,36,0.7)] hover:bg-ink-800 dark:bg-white dark:text-ink-950 dark:hover:bg-slate-100",
  brand:
    "bg-brand-600 text-white shadow-glow hover:bg-brand-500",
  lime:
    "bg-lime text-ink-950 shadow-[0_14px_34px_-16px_rgba(200,245,106,0.8)] hover:bg-[#d5fa86]",
  secondary:
    "border border-ink-200 bg-white text-ink-800 shadow-sm hover:border-ink-300 hover:bg-ink-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:border-white/20 dark:hover:bg-white/[0.08]",
  ghost:
    "text-ink-600 hover:bg-ink-100 hover:text-ink-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
  danger:
    "bg-rose-600 text-white shadow-[0_14px_30px_-14px_rgba(225,29,72,0.7)] hover:bg-rose-500",
  outline:
    "border border-ink-300 text-ink-800 hover:border-ink-900 hover:bg-ink-50 dark:border-white/15 dark:text-slate-100 dark:hover:border-white/40 dark:hover:bg-white/[0.05]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-[52px] px-7 text-[15px]",
  icon: "h-10 w-10 p-0",
};

export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
