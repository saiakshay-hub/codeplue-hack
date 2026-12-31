import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Download,
  FileText,
  ListChecks,
  PencilLine,
  Plus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { Activity, ActivityType, Project } from "../../types";
import { cn, projectRoute, timeAgo } from "../../lib/utils";

const TYPE_META: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  created: { icon: Plus, className: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300" },
  analysis: { icon: Sparkles, className: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300" },
  answered: { icon: ListChecks, className: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300" },
  requirements: { icon: ClipboardCheck, className: "bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300" },
  updated: { icon: PencilLine, className: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
  brief: { icon: FileText, className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
  export: { icon: Download, className: "bg-ink-100 text-ink-700 dark:bg-white/10 dark:text-slate-200" },
  renamed: { icon: PencilLine, className: "bg-ink-100 text-ink-600 dark:bg-white/10 dark:text-slate-300" },
};

interface ActivityFeedProps {
  activities: Activity[];
  projects: Project[];
  limit?: number;
  showHeader?: boolean;
  className?: string;
}

export function ActivityFeed({
  activities,
  projects,
  limit = 6,
  showHeader = true,
  className,
}: ActivityFeedProps) {
  const projectMap = new Map(projects.map((project) => [project.id, project]));
  const visible = activities.slice(0, limit);

  return (
    <section className={cn("surface overflow-hidden", className)}>
      {showHeader ? (
        <div className="flex items-center justify-between gap-3 border-b border-ink-200/60 px-5 py-4 dark:border-white/[0.07] sm:px-6">
          <div>
            <h2 className="text-base font-bold tracking-tight text-ink-950 dark:text-white">
              Recent activity
            </h2>
            <p className="mt-0.5 text-xs text-ink-500 dark:text-slate-400">
              Your workspace, in motion.
            </p>
          </div>
          <Link
            to="/history"
            className="text-xs font-semibold text-brand-600 transition hover:text-brand-500 dark:text-brand-300"
          >
            View history
          </Link>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="px-5 py-10 text-center sm:px-6">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-ink-100 text-ink-400 dark:bg-white/[0.05] dark:text-slate-500">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-ink-800 dark:text-slate-200">
            No activity yet
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-500 dark:text-slate-400">
            Start a brief and your milestones will show up here as you go.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-ink-200/50 dark:divide-white/[0.06]">
          {visible.map((activity) => {
            const meta = TYPE_META[activity.type];
            const Icon = meta.icon;
            const project = projectMap.get(activity.projectId);
            const content = (
              <>
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                    meta.className,
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium leading-snug text-ink-800 dark:text-slate-200">
                    {activity.message}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-400 dark:text-slate-500">
                    <span className="font-semibold text-ink-500 dark:text-slate-400">
                      {activity.projectTitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{timeAgo(activity.timestamp)}</span>
                  </span>
                </span>
              </>
            );
            return (
              <li key={activity.id}>
                {project ? (
                  <Link
                    to={projectRoute(project)}
                    className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-ink-50/70 dark:hover:bg-white/[0.03] sm:px-6"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-start gap-3 px-5 py-3.5 sm:px-6">{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
