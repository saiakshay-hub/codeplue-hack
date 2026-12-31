import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Compass, LayoutDashboard, Sparkles } from "lucide-react";
import { buttonStyles } from "../components/ui/Button";

export function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-3xl flex-col items-center justify-center py-10 text-center">
      <div className="relative">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-300/30 blur-3xl dark:bg-brand-600/25" />
        <motion.p
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative select-none text-[7rem] font-extrabold leading-none tracking-[-0.06em] text-ink-950 dark:text-white sm:text-[10rem]"
        >
          4
          <span className="font-serif text-[1.05em] font-normal italic tracking-[-0.03em] text-brand-600 dark:text-lime">
            0
          </span>
          4
        </motion.p>
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="absolute -right-3 top-2 flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-200/70 bg-white text-brand-600 shadow-card dark:border-white/10 dark:bg-[#151524] dark:text-lime sm:-right-6"
        >
          <Compass className="h-5 w-5" />
        </motion.span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="relative"
      >
        <p className="eyebrow justify-center">
          <Sparkles className="h-3.5 w-3.5" />
          Page not found
        </p>
        <h1 className="mt-3 text-balance text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
          This page wandered off the{" "}
          <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-brand-600 dark:text-lime">
            whiteboard.
          </span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-pretty text-sm leading-relaxed text-ink-500 dark:text-slate-400 sm:text-[15px]">
          The link may be outdated, or the page moved while you were building. Your projects are
          still safe in the workspace — pick up from the dashboard or start a fresh idea.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/dashboard" className={buttonStyles("brand", "md")}>
            <LayoutDashboard className="h-4 w-4" />
            Back to dashboard
          </Link>
          <Link to="/analyst" className={buttonStyles("secondary", "md")}>
            Start a new idea
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <p className="mt-5 text-xs text-ink-400 dark:text-slate-500">
          Or head back to the{" "}
          <Link
            to="/"
            className="font-semibold text-brand-600 underline-offset-4 transition hover:underline dark:text-brand-300"
          >
            home page
          </Link>
          .
        </p>
      </motion.div>
    </div>
  );
}
