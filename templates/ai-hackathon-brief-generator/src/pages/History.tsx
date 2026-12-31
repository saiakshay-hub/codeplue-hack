import { forwardRef, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FolderClock,
  FolderPlus,
  PencilLine,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DOMAINS } from "../data/domains";
import type { Project, ProjectStatus } from "../types";
import { cn, formatDate, projectRoute, stepLabel, timeAgo } from "../lib/utils";
import { AutoTextarea } from "../components/ui/AutoTextarea";
import { Button, buttonStyles } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";
import { ProgressBar, StatusPill } from "../components/ui/ProgressBar";

type StatusFilter = "all" | ProjectStatus;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All projects" },
  { key: "draft", label: "Drafts" },
  { key: "in_progress", label: "Ongoing" },
  { key: "completed", label: "Completed" },
];

function statusMatches(project: Project, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  return project.status === filter;
}

function ctaLabel(project: Project): string {
  if (project.step === "brief") return "Open brief";
  if (project.step === "requirements") return "View requirements";
  if (project.step === "idea") return "Continue in Analyst";
  return "Continue clarifying";
}

interface HistoryRowProps {
  project: Project;
  index: number;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

// forwardRef so AnimatePresence's popLayout mode can measure the row while it exits.
const HistoryRow = forwardRef<HTMLElement, HistoryRowProps>(function HistoryRow(
  { project, index, onEdit, onDelete },
  ref,
) {
  const domain = DOMAINS[project.domain];
  const destination = projectRoute(project);

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.24), ease: [0.22, 1, 0.36, 1] }}
      className="surface group relative overflow-hidden p-5 transition-shadow hover:shadow-card sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full opacity-45 blur-2xl transition-opacity duration-300 group-hover:opacity-80"
        style={{ backgroundColor: domain.soft }}
        aria-hidden="true"
      />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold text-ink-950 shadow-sm"
            style={{ backgroundColor: domain.soft }}
          >
            {project.title.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-500 dark:text-slate-400">
                {domain.label}
              </span>
              <span className="h-1 w-1 rounded-full bg-ink-300 dark:bg-slate-600" />
              <StatusPill status={project.status} />
              {project.isSample ? (
                <span className="rounded-full border border-ink-200/80 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-ink-400 dark:border-white/10 dark:text-slate-500">
                  Sample
                </span>
              ) : null}
            </div>
            <Link
              to={destination}
              className="mt-1.5 inline-flex items-start gap-1.5 text-lg font-bold tracking-[-0.025em] text-ink-950 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-200 sm:text-xl"
            >
              <span className="line-clamp-1">{project.title}</span>
              <ArrowUpRight className="mt-1.5 h-4 w-4 shrink-0 opacity-40 transition group-hover:translate-x-0.5 group-hover:opacity-80" />
            </Link>
            <p className="mt-1.5 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-ink-500 dark:text-slate-400">
              {project.idea}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-400 dark:text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3" />
                Updated {timeAgo(project.updatedAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span>Created {formatDate(project.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{stepLabel(project.step)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 lg:w-[270px]">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-700 dark:text-slate-300">
                {project.step === "brief" ? "Ready to submit" : stepLabel(project.step)}
              </span>
              <span className="font-mono text-[11px] font-medium text-ink-500 dark:text-slate-400">
                {project.progress}%
              </span>
            </div>
            <ProgressBar value={project.progress} tone="auto" className="mt-2" height="sm" />
          </div>
          <div className="flex items-center gap-2">
            <Link to={destination} className={buttonStyles("primary", "sm", "flex-1 justify-between")}>
              {ctaLabel(project)}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => onEdit(project)}
              aria-label={`Edit ${project.title}`}
              title="Edit project"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-ink-500 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 dark:border-white/10 dark:text-slate-400 dark:hover:border-brand-400/40 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
            >
              <PencilLine className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              aria-label={`Delete ${project.title}`}
              title="Delete project"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-ink-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-slate-400 dark:hover:border-rose-400/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
});

export function History() {
  const { projects, updateProjectDetails, deleteProject, restoreSampleProjects } = useApp();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [editTarget, setEditTarget] = useState<Project | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editIdea, setEditIdea] = useState("");
  const [editError, setEditError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  // Keep the edit modal closed if its project disappears.
  useEffect(() => {
    if (editTarget && !projects.some((project) => project.id === editTarget.id)) {
      setEditTarget(null);
    }
    if (deleteTarget && !projects.some((project) => project.id === deleteTarget.id)) {
      setDeleteTarget(null);
    }
  }, [projects, editTarget, deleteTarget]);

  const counts = useMemo(() => {
    const map: Record<StatusFilter, number> = {
      all: projects.length,
      draft: 0,
      in_progress: 0,
      completed: 0,
    };
    for (const project of projects) {
      map[project.status] += 1;
    }
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...projects]
      .filter((project) => statusMatches(project, filter))
      .filter((project) => {
        if (!needle) return true;
        return (
          project.title.toLowerCase().includes(needle) ||
          project.idea.toLowerCase().includes(needle) ||
          DOMAINS[project.domain].label.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [projects, query, filter]);

  const openEdit = (project: Project) => {
    setEditTarget(project);
    setEditTitle(project.title);
    setEditIdea(project.idea);
    setEditError("");
  };

  const closeEdit = () => {
    setEditTarget(null);
    setEditError("");
  };

  const normalizedIdea = editIdea.trim().replace(/\s+/g, " ");
  const ideaChanged = Boolean(editTarget && normalizedIdea !== editTarget.idea);
  const titleChanged = Boolean(editTarget && editTitle.trim() !== editTarget.title);

  const saveEdit = () => {
    if (!editTarget) return;
    if (!editTitle.trim()) {
      setEditError("Give your project a title so you can find it later.");
      return;
    }
    if (normalizedIdea.length < 8) {
      setEditError("Describe the idea in at least a short sentence so the analyst has something to work with.");
      return;
    }
    if (!titleChanged && !ideaChanged) {
      closeEdit();
      return;
    }
    updateProjectDetails(editTarget.id, {
      title: editTitle.trim(),
      idea: normalizedIdea,
    });
    closeEdit();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteProject(deleteTarget.id);
    setDeleteTarget(null);
  };

  const clearFilters = () => {
    setQuery("");
    setFilter("all");
  };

  const hasProjects = projects.length > 0;
  const hasQuery = query.trim().length > 0;
  const hasActiveFilters = hasQuery || filter !== "all";
  const emptyCopy = hasQuery
    ? {
        title: "No projects match that search",
        description:
          "Try a different keyword or switch the status filter. Your projects are still safe in the workspace.",
      }
    : filter === "draft"
      ? {
          title: "No draft projects right now",
          description:
            "Drafts are ideas you've saved but not yet shaped. Switch back to all projects to see everything in your workspace.",
        }
      : filter === "in_progress"
        ? {
            title: "Nothing in progress right now",
            description:
              "Projects appear here while you're answering questions or refining requirements. Switch back to all projects to see finished briefs or start something new.",
          }
        : {
            title: "No completed briefs yet",
            description:
              "A project lands here once its requirements are confirmed and its brief is generated. Switch back to all projects and keep shaping one.",
          };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <FolderClock className="h-3.5 w-3.5" />
              Project history
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
              Every idea you&apos;ve{" "}
              <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-brand-600 dark:text-lime">
                shaped.
              </span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-500 dark:text-slate-400 sm:text-[15px]">
              Search, resume, rename, or clear out projects. Everything lives in this browser and
              saves automatically.
            </p>
          </div>
          <div className="shrink-0">
            <Link to="/analyst" className={buttonStyles("brand", "lg", "w-full sm:w-auto")}>
              <Plus className="h-[18px] w-[18px]" strokeWidth={2.3} />
              New Project
            </Link>
          </div>
        </div>
      </motion.div>

      {hasProjects ? (
        <>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="surface flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400 dark:text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title, idea, or domain..."
                aria-label="Search projects"
                className="field h-11 rounded-2xl py-2.5 pl-10 pr-10"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-400 transition hover:bg-ink-100 hover:text-ink-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-ink-50/80 p-1.5 dark:bg-white/[0.04]">
              {FILTERS.map((item) => {
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition",
                      active
                        ? "bg-white text-ink-950 shadow-sm dark:bg-white/[0.1] dark:text-white"
                        : "text-ink-500 hover:text-ink-900 dark:text-slate-400 dark:hover:text-white",
                    )}
                  >
                    {item.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none",
                        active
                          ? "bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200"
                          : "bg-ink-200/60 text-ink-500 dark:bg-white/[0.07] dark:text-slate-400",
                      )}
                    >
                      {counts[item.key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          <div className="flex items-center justify-between gap-3 px-1">
            <p className="text-xs text-ink-500 dark:text-slate-400">
              Showing{" "}
              <span className="font-semibold text-ink-800 dark:text-slate-200">
                {filtered.length}
              </span>{" "}
              of {projects.length} {projects.length === 1 ? "project" : "projects"}
              {hasActiveFilters ? " matching your filters" : ", most recently updated first"}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 transition hover:text-brand-500 dark:text-brand-300 dark:hover:text-brand-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear filters
              </button>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={emptyCopy.title}
              description={emptyCopy.description}
              action={
                <Button variant="brand" onClick={clearFilters}>
                  <RotateCcw className="h-4 w-4" />
                  Clear filters
                </Button>
              }
            />
          ) : (
            <motion.div layout className="space-y-4">
              <AnimatePresence mode="popLayout" initial={false}>
                {filtered.map((project, index) => (
                  <HistoryRow
                    key={project.id}
                    project={project}
                    index={index}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </>
      ) : (
        <EmptyState
          icon={FolderPlus}
          title="No projects in your history yet"
          description="Start with a rough idea in the AI Analyst, or bring back the sample projects to explore a finished brief, requirements doc, and in-progress concepts."
          action={
            <Link to="/analyst" className={buttonStyles("brand", "md")}>
              <Sparkles className="h-4 w-4" />
              Start a new idea
            </Link>
          }
          secondaryAction={
            <Button variant="secondary" onClick={restoreSampleProjects}>
              Restore sample projects
            </Button>
          }
        />
      )}

      {hasProjects ? (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed border-ink-300/70 bg-white/40 px-5 py-4 text-center sm:flex-row sm:text-left dark:border-white/12 dark:bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            <p className="text-xs leading-relaxed text-ink-500 dark:text-slate-400">
              Deleted something by accident? Sample projects can be restored at any time.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={restoreSampleProjects} className="shrink-0">
            <RotateCcw className="h-3.5 w-3.5" />
            Restore samples
          </Button>
        </div>
      ) : null}

      {/* Edit modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={closeEdit}
        title="Edit project"
        description="Rename the project, or rewrite the idea to steer it in a new direction."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeEdit}>
              Cancel
            </Button>
            <Button variant="brand" onClick={saveEdit}>
              {ideaChanged ? "Save & restart clarification" : "Save changes"}
              {ideaChanged ? (
                <RotateCcw className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor="history-edit-title"
              className="mb-1.5 block text-xs font-semibold text-ink-600 dark:text-slate-300"
            >
              Project title
            </label>
            <input
              id="history-edit-title"
              value={editTitle}
              onChange={(event) => {
                setEditTitle(event.target.value);
                if (editError) setEditError("");
              }}
              maxLength={90}
              placeholder="Project title"
              className="field py-2.5"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="history-edit-idea"
                className="block text-xs font-semibold text-ink-600 dark:text-slate-300"
              >
                Hackathon idea
              </label>
              <span className="font-mono text-[10px] text-ink-400 dark:text-slate-500">
                {editIdea.trim().length}/600
              </span>
            </div>
            <AutoTextarea
              id="history-edit-idea"
              value={editIdea}
              onChange={(event) => {
                setEditIdea(event.target.value);
                if (editError) setEditError("");
              }}
              minHeight={110}
              maxLength={600}
              placeholder="Describe your idea..."
              className="field py-3 text-[13.5px] leading-relaxed"
            />
          </div>

          <AnimatePresence initial={false} mode="wait">
            {ideaChanged ? (
              <motion.div
                key="reset-warning"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/[0.07] dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    <span className="font-bold">Changing the idea restarts the project.</span> The
                    analyst will re-read the new idea, and your current answers, requirements, and
                    brief will be cleared so nothing stale carries over. The project title and its
                    history stay.
                  </p>
                </div>
              </motion.div>
            ) : titleChanged ? (
              <motion.div
                key="rename-note"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-[12.5px] leading-relaxed text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/[0.06] dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    <span className="font-bold">Renaming only.</span> Your answers, requirements,
                    brief, and progress stay exactly as they are.
                  </p>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {editError ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-300"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {editError}
            </p>
          ) : null}
        </div>
      </Modal>

      {/* Delete confirmation */}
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
            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" />
              Delete project
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4 text-[13px] leading-relaxed text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/[0.07] dark:text-rose-200">
          <Trash2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This action cannot be undone. If it&apos;s a sample project, you can bring it back later
            with &ldquo;Restore samples&rdquo;.
          </p>
        </div>
      </Modal>
    </div>
  );
}
