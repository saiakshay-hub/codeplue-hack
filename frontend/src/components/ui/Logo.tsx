import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { cn } from "../../lib/utils";

interface LogoProps {
  to?: string;
  compact?: boolean;
  className?: string;
  onClick?: () => void;
}

export function Logo({ to = "/", compact = false, className, onClick }: LogoProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="HackBrief AI home"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 text-white shadow-glow transition-transform duration-300 group-hover:-rotate-6">
        <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-lime dark:border-[#080812]" />
      </span>
      {!compact && (
        <span className="flex items-baseline gap-1.5 text-[19px] font-extrabold leading-none tracking-[-0.03em] text-ink-950 dark:text-white">
          HackBrief
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-lime">
            AI
          </span>
        </span>
      )}
    </Link>
  );
}
