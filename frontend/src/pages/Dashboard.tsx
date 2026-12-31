import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FolderPlus,
  Layers3,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DOMAINS } from "../data/domains";
import type { Project } from "../types";
import { ActivityFeed } from "../components/dashboard/ActivityFeed";
import { ProjectCard } from "../components/dashboard/ProjectCard";
import { Button, buttonStyles } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";
import { ProgressBar } from "../components/ui/ProgressBar";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

export function Dashboard() {
  const { projects, activities, deleteProject, restoreSampleProjects } = useApp();
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const total = projects.length;
  const completed = projects.filter((project) => project.status === "completed");
  const ongoing = projects.filter((project) => project.status !== "completed");
  const domainKeys = Array.from(new Set(projects.map((project) => project.domain)));
  const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;
  const avgOngoing =
    ongoing.length > 0
      ? Math.round(ongoing.reduce((sum, project) => sum + project.progress, 0) / ongoing.length)
      : 0;
  const sortedProjects = [...projects].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteProject(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-7">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item} className="max-w-2xl">
          <p className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_0_3px_rgba(200,245,106,0.25)]" />
            Your workspace
          </p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
            Welcome back,{" "}
            <span className="font-serif text-[1.12em] font-normal italic tracking-[-0.01em] text-brand-600 dark:text-lime">
              builder.
            </span>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink-500 dark:text-slate-400 sm:text-[15px]">
            Pick up where you left off, or turn a fresh idea into a structured brief your team can
            actually build from.
          </p>
        </motion.div>
        <motion.div variants={item} className="shrink-0">
          <Link to="/analyst" className={buttonStyles("brand", "lg", "w-full sm:w-auto")}>
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.3} />
            New Project
          </Link>
        </motion.div>
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-3"
      >
        <motion.div variants={item} className="surface relative overflow-hidden p-5 sm:p-6">
          <Layers3
            className="pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 text-brand-500 opacity-[0.07] dark:opacity-[0.1]"
            strokeWidth={1.2}
          />
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-500 dark:text-slate-400">Total projects</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <Layers3 className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-4 text-[42px] font-extrabold leading-none tracking-[-0.04em] text-ink-950 dark:text-white">
            {total}
          </p>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xs text-ink-500 dark:text-slate-400">
              {total === 0
                ? "Your first brief starts with one idea."
                : `Across ${domainKeys.length} ${domainKeys.length === 1 ? "domain" : "domains"}`}
            </p>
            {domainKeys.length > 0 ? (
              <div className="flex -space-x-1.5">
                {domainKeys.slice(0, 5).map((key) => (
                  <span
                    key={key}
                    title={DOMAINS[key].label}
                    className="h-5 w-5 rounded-full border-2 border-white dark:border-[#11111E]"
                    style={{ backgroundColor: DOMAINS[key].accent }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </motion.div>

        <motion.div variants={item} className="surface relative overflow-hidden p-5 sm:p-6">
          <CheckCircle2
            className="pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 text-emerald-500 opacity-[0.08] dark:opacity-[0.12]"
            strokeWidth={1.2}
          />
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-500 dark:text-slate-400">
              Completed projects
            </p>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300">
              <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-4 text-[42px] font-extrabold leading-none tracking-[-0.04em] text-ink-950 dark:text-white">
            {completed.length}
          </p>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-500 dark:text-slate-400">
                {completed.length === 0
                  ? "No briefs ready to submit yet"
                  : `${completionRate}% of projects are submission-ready`}
              </span>
              <span className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                {completionRate}%
              </span>
            </div>
            <ProgressBar value={completionRate} tone="lime" height="sm" className="mt-2" />
          </div>
        </motion.div>

        <motion.div variants={item} className="surface relative overflow-hidden p-5 sm:p-6">
          <Clock3
            className="pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 text-amber-500 opacity-[0.08] dark:opacity-[0.12]"
            strokeWidth={1.2}
          />
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-500 dark:text-slate-400">Ongoing projects</p>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
              <Clock3 className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
          </div>
          <p className="mt-4 text-[42px] font-extrabold leading-none tracking-[-0.04em] text-ink-950 dark:text-white">
            {ongoing.length}
          </p>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-500 dark:text-slate-400">
                {ongoing.length === 0
                  ? "Nothing in motion right now"
                  : `Average progress ${avgOngoing}%`}
              </span>
              <span className="font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                {avgOngoing}%
              </span>
            </div>
            <ProgressBar value={avgOngoing} tone="amber" height="sm" className="mt-2" />
          </div>
        </motion.div>
      </motion.div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold tracking-tight text-ink-950 dark:text-white">
                Your projects
              </h2>
              <span className="rounded-full bg-ink-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink-500 dark:bg-white/[0.07] dark:text-slate-400">
                {total}
              </span>
            </div>
            {total > 0 ? (
              <Link
                to="/history"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : null}
          </div>

          {total === 0 ? (
            <EmptyState
              icon={FolderPlus}
              title="Your workspace is a blank canvas"
              description="Describe a rough hackathon idea in the AI Analyst and watch it turn into questions, requirements, and a submission-ready brief."
              action={
                <Link to="/analyst" className={buttonStyles("brand", "md")}>
                  <Sparkles className="h-4 w-4" />
                  Create your first brief
                </Link>
              }
              secondaryAction={
                <Button variant="secondary" onClick={restoreSampleProjects}>
                  Restore sample projects
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {sortedProjects.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={index}
                  onDelete={setDeleteTarget}
                />
              ))}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(sortedProjects.length * 0.05, 0.3) }}
              >
                <Link
                  to="/analyst"
                  className="group flex min-h-[250px] flex-col items-center justify-center rounded-3xl border border-dashed border-ink-300/80 bg-white/40 p-6 text-center transition-all hover:-translate-y-1 hover:border-brand-400 hover:bg-white hover:shadow-soft dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-brand-400/60 dark:hover:bg-white/[0.04]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-950 text-white transition-transform duration-300 group-hover:rotate-90 group-hover:bg-brand-600 dark:bg-white dark:text-ink-950 dark:group-hover:bg-brand-500 dark:group-hover:text-white">
                    <Plus className="h-5 w-5" strokeWidth={2.2} />
                  </span>
                  <p className="mt-4 text-base font-bold text-ink-900 dark:text-white">
                    Start something new
                  </p>
                  <p className="mt-1.5 max-w-[230px] text-[13px] leading-relaxed text-ink-500 dark:text-slate-400">
                    Bring a vague idea. Leave with a brief that feels inevitable.
                  </p>
                </Link>
              </motion.div>
            </div>
          )}
        </section>

        <ActivityFeed activities={activities} projects={projects} limit={7} className="xl:sticky xl:top-24" />
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this project?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and all of its answers, requirements, and brief will be permanently removed from this browser.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Keep project
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              <Trash2 className="h-4 w-4" />
              Delete project
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4 text-[13px] leading-relaxed text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/[0.07] dark:text-rose-200">
          <Trash2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>This action cannot be undone. Sample projects can be restored later from an empty workspace.</p>
        </div>
      </Modal>
    </div>
  );
}
