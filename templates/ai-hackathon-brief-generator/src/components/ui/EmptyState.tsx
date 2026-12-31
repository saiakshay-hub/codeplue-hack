import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden rounded-[28px] border border-dashed border-ink-300/80 bg-white/60 px-6 py-14 text-center dark:border-white/15 dark:bg-white/[0.025]",
        className,
      )}
    >
      <div className="dot-bg pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-[22px] border border-ink-200/70 bg-white text-brand-600 shadow-soft dark:border-white/10 dark:bg-white/[0.05] dark:text-brand-300">
        <Icon className="h-7 w-7" strokeWidth={1.7} />
      </div>
      <h3 className="relative mt-5 max-w-md text-xl font-bold tracking-tight text-ink-950 dark:text-white">
        {title}
      </h3>
      <p className="relative mt-2 max-w-md text-sm leading-relaxed text-ink-500 dark:text-slate-400">
        {description}
      </p>
      {action || secondaryAction ? (
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
