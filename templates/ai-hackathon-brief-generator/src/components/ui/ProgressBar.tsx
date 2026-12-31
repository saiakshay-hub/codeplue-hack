import { motion } from "framer-motion";
import type { ProjectStatus } from "../../types";
import { cn } from "../../lib/utils";

interface ProgressBarProps {
  value: number;
  tone?: "brand" | "lime" | "amber" | "auto";
  className?: string;
  height?: "sm" | "md";
}

export function ProgressBar({ value, tone = "brand", className, height = "md" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const resolvedTone =
    tone === "auto" ? (clamped >= 100 ? "lime" : clamped >= 60 ? "brand" : "amber") : tone;
  const bar =
    resolvedTone === "lime"
      ? "bg-gradient-to-r from-emerald-400 to-lime"
      : resolvedTone === "amber"
        ? "bg-gradient-to-r from-amber-400 to-orange-400"
        : "bg-gradient-to-r from-brand-500 to-[#9B7BFF]";
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "w-full overflow-hidden rounded-full bg-ink-100 dark:bg-white/[0.08]",
        height === "sm" ? "h-1.5" : "h-2",
        className,
      )}
    >
      <motion.div
        className={cn("h-full rounded-full", bar)}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

const STATUS_STYLES: Record<ProjectStatus, { label: string; className: string; dot: string }> = {
  draft: {
    label: "Draft",
    className: "bg-ink-100 text-ink-600 dark:bg-white/[0.07] dark:text-slate-300",
    dot: "bg-ink-400",
  },
  in_progress: {
    label: "Ongoing",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  completed: {
    label: "Complete",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
};

export function StatusPill({ status, className }: { status: ProjectStatus; className?: string }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        style.className,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {style.label}
    </span>
  );
}

export function statusLabel(status: ProjectStatus): string {
  return STATUS_STYLES[status].label;
}
