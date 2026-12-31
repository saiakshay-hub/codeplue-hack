import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Trash2 } from "lucide-react";
import { DOMAINS } from "../../data/domains";
import { projectRoute, stepLabel, timeAgo } from "../../lib/utils";
import type { Project } from "../../types";
import { ProgressBar, StatusPill } from "../ui/ProgressBar";
import { buttonStyles } from "../ui/Button";

interface ProjectCardProps {
  project: Project;
  onDelete?: (project: Project) => void;
  index?: number;
}

export function ProjectCard({ project, onDelete, index = 0 }: ProjectCardProps) {
  const domain = DOMAINS[project.domain];
  const destination = projectRoute(project);
  const ctaLabel =
    project.step === "brief"
      ? "View brief"
      : project.step === "requirements"
        ? "Review requirements"
        : project.step === "idea"
          ? "Continue in Analyst"
          : "Continue clarifying";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="surface group relative flex flex-col overflow-hidden p-5 sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-50 blur-2xl transition-opacity duration-300 group-hover:opacity-80"
        style={{ backgroundColor: domain.soft }}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-ink-950 shadow-sm"
            style={{ backgroundColor: domain.soft, color: "#0D1024" }}
          >
            {project.title.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-500 dark:text-slate-400">
              {domain.label}
            </p>
            <p className="text-[11px] text-ink-400 dark:text-slate-500">
              Created {timeAgo(project.createdAt)}
            </p>
          </div>
        </div>
        <StatusPill status={project.status} />
      </div>

      <div className="relative mt-4 flex-1">
        <Link
          to={destination}
          className="inline-flex items-start gap-1 text-xl font-bold tracking-[-0.025em] text-ink-950 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-200"
        >
          <span className="line-clamp-2">{project.title}</span>
          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-60" />
        </Link>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-500 dark:text-slate-400">
          {project.idea}
        </p>
      </div>

      {project.agentAnalysis ? (
        <details className="relative mt-4 rounded-2xl border border-brand-200/70 bg-brand-50/60 px-3.5 py-3 dark:border-brand-400/20 dark:bg-brand-500/[0.06]">
          <summary className="cursor-pointer text-xs font-bold text-brand-700 marker:text-brand-500 dark:text-brand-200">
            Final AI analysis
          </summary>
          <p className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-600 dark:text-slate-300">
            {project.agentAnalysis}
          </p>
        </details>
      ) : null}

      <div className="relative mt-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-ink-700 dark:text-slate-300">
            {stepLabel(project.step)}
          </span>
          <span className="font-mono text-[11px] font-medium text-ink-500 dark:text-slate-400">
            {project.progress}%
          </span>
        </div>
        <ProgressBar value={project.progress} tone="auto" className="mt-2.5" />
      </div>

      <div className="relative mt-5 flex items-center gap-2 border-t border-ink-200/60 pt-4 dark:border-white/[0.07]">
        <Link
          to={destination}
          className={buttonStyles("primary", "sm", "flex-1 justify-between bg-ink-950 dark:bg-white")}
        >
          {ctaLabel}
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(project)}
            aria-label={`Delete ${project.title}`}
            title="Delete project"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-ink-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-slate-500 dark:hover:border-rose-400/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </motion.article>
  );
}
