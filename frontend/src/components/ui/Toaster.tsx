import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/utils";

const ICONS = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
};

const TONES = {
  success: "text-emerald-500",
  info: "text-brand-500",
  error: "text-rose-500",
};

export function Toaster() {
  const { toasts, dismissToast } = useApp();
  return createPortal(
    <div className="pointer-events-none fixed bottom-5 right-5 z-[110] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.kind];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-ink-200/70 bg-white/95 p-3.5 pr-2.5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-[#151524]/95"
              role="status"
            >
              <Icon className={cn("mt-0.5 h-[18px] w-[18px] shrink-0", TONES[toast.kind])} />
              <p className="flex-1 text-sm font-medium leading-snug text-ink-800 dark:text-slate-100">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-full p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
