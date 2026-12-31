import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Circle,
  FolderClock,
  LayoutDashboard,
  Lock,
  Menu,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import { DOMAINS } from "../../data/domains";
import { cn, projectRoute } from "../../lib/utils";
import { Logo } from "../ui/Logo";
import { ThemeToggle } from "../ui/ThemeToggle";
import { Button, buttonStyles } from "../ui/Button";

const PRIMARY_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/analyst", label: "AI Analyst", icon: Sparkles, end: false },
  { to: "/history", label: "Project History", icon: FolderClock, end: false },
];

function pageTitle(pathname: string, projectTitle?: string): string {
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/analyst")) return "AI Analyst";
  if (pathname.startsWith("/history")) return "Project History";
  if (pathname.startsWith("/projects/")) return projectTitle ?? "Project";
  return "Workspace";
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { projects } = useApp();
  const location = useLocation();
  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)/);
  const analystProjectId = location.pathname.startsWith("/analyst")
    ? new URLSearchParams(location.search).get("project")
    : null;
  const activeProjectId = projectMatch?.[1] ?? analystProjectId ?? undefined;
  const activeProject = projects.find((project) => project.id === activeProjectId);
  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const allAnswered = activeProject
    ? activeProject.step === "requirements" || activeProject.step === "brief"
    : false;

  const flowSteps = activeProject
    ? [
        {
          label: "Clarify & answers",
          to: `/analyst?project=${activeProject.id}`,
          locked: false,
          done: allAnswered,
          current: location.pathname.startsWith("/analyst"),
        },
        {
          label: "Requirements",
          to: `/projects/${activeProject.id}/requirements`,
          locked: !allAnswered,
          done: Boolean(activeProject.brief),
          current: location.pathname.endsWith("/requirements"),
        },
        {
          label: "Project brief",
          to: `/projects/${activeProject.id}/brief`,
          locked: !activeProject.brief,
          done: Boolean(activeProject.brief),
          current: location.pathname.endsWith("/brief"),
        },
      ]
    : [];

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex items-center justify-between px-1">
        <Logo onClick={onNavigate} />
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 dark:text-slate-400 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <nav className="mt-7" aria-label="Primary navigation">
        <p className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
          Workspace
        </p>
        <div className="mt-2.5 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-all",
                    isActive
                      ? "bg-brand-600 text-white shadow-[0_14px_30px_-14px_rgba(85,66,228,0.85)]"
                      : "text-ink-600 hover:bg-ink-100/80 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] transition-colors",
                        isActive ? "text-white" : "text-ink-400 group-hover:text-brand-500 dark:text-slate-500",
                      )}
                      strokeWidth={1.9}
                    />
                    {item.label}
                    {item.label === "AI Analyst" && (
                      <span
                        className={cn(
                          "ml-auto rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider",
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-lime/60 text-ink-900 dark:bg-lime/20 dark:text-lime",
                        )}
                      >
                        AI
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {activeProject ? (
        <div className="mt-7">
          <p className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
            Active project
          </p>
          <div className="mt-2.5 rounded-2xl border border-ink-200/70 bg-ink-50/60 p-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
            {flowSteps.map((step) => {
              const content = (
                <>
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] transition",
                      step.done
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : step.current
                          ? "border-brand-500 bg-brand-500 text-white"
                          : "border-ink-300 text-ink-400 dark:border-white/15 dark:text-slate-500",
                    )}
                  >
                    {step.done ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : step.locked ? (
                      <Lock className="h-2.5 w-2.5" />
                    ) : (
                      <Circle className="h-2 w-2 fill-current" />
                    )}
                  </span>
                  <span className="flex-1">{step.label}</span>
                  {!step.locked && (
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-60" />
                  )}
                </>
              );
              if (step.locked) {
                return (
                  <div
                    key={step.label}
                    className="flex cursor-not-allowed items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-ink-400 dark:text-slate-600"
                    title="Complete the previous step to unlock"
                  >
                    {content}
                  </div>
                );
              }
              return (
                <Link
                  key={step.label}
                  to={step.to}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition",
                    step.current
                      ? "bg-white text-ink-950 shadow-sm dark:bg-white/[0.08] dark:text-white"
                      : "text-ink-600 hover:bg-white/70 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-white",
                  )}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="mt-7">
        <div className="flex items-center justify-between px-3">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
            Recent projects
          </p>
          <Link
            to="/history"
            onClick={onNavigate}
            className="text-[11px] font-semibold text-brand-600 transition hover:text-brand-500 dark:text-brand-300"
          >
            View all
          </Link>
        </div>
        {recentProjects.length === 0 ? (
          <p className="mt-3 px-3 text-xs leading-relaxed text-ink-400 dark:text-slate-500">
            No projects yet. Start with an idea and your work will appear here.
          </p>
        ) : (
          <div className="mt-2.5 space-y-1">
            {recentProjects.map((project) => {
              const domain = DOMAINS[project.domain];
              const isCurrent = project.id === activeProjectId;
              return (
                <Link
                  key={project.id}
                  to={projectRoute(project)}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-xl px-3 py-2 transition",
                    isCurrent
                      ? "bg-ink-100/80 dark:bg-white/[0.06]"
                      : "hover:bg-ink-100/60 dark:hover:bg-white/[0.04]",
                  )}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-ink-950"
                    style={{ backgroundColor: domain.soft }}
                  >
                    {project.title.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink-800 dark:text-slate-200">
                      {project.title}
                    </span>
                    <span className="block text-[10.5px] text-ink-400 dark:text-slate-500">
                      {project.brief ? "Ready to submit" : `${project.progress}% complete`}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-auto pt-8">
        <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-lime/50 blur-2xl dark:bg-brand-600/30" />
          <div className="relative flex items-center gap-2 text-[13px] font-bold text-ink-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Local-first workspace
          </div>
          <p className="relative mt-1.5 text-[11.5px] leading-relaxed text-ink-500 dark:text-slate-400">
            Projects save automatically to this browser. No account, no cloud, no waiting.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { projects } = useApp();
  const location = useLocation();
  const outlet = useOutlet();
  const [mobileOpen, setMobileOpen] = useState(false);

  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)/);
  const activeProject = projects.find((project) => project.id === projectMatch?.[1]);
  const title = pageTitle(location.pathname, activeProject?.title);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-[#F6F5FB] text-ink-900 dark:bg-[#080812] dark:text-slate-100">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-40 top-0 h-[420px] w-[420px] rounded-full bg-brand-400/10 blur-[110px] dark:bg-brand-600/15" />
        <div className="absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-lime/20 blur-[120px] dark:bg-brand-700/10" />
      </div>

      <div className="relative z-10 lg:flex">
        <aside className="hidden w-[272px] shrink-0 border-r border-ink-200/70 bg-white/70 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#0B0B16]/80 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          <div className="h-full overflow-y-auto px-5 py-6">
            <SidebarContent />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-ink-200/60 bg-[#F6F5FB]/85 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#080812]/80">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200/80 bg-white text-ink-700 transition hover:bg-ink-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 lg:hidden"
              >
                <Menu className="h-[18px] w-[18px]" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="hidden font-mono text-[9.5px] font-medium uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500 sm:block">
                  Workspace / {title}
                </p>
                <p className="truncate text-[15px] font-bold tracking-tight text-ink-950 dark:text-white sm:mt-0.5 sm:text-sm">
                  {title}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <Link
                  to="/analyst"
                  className={buttonStyles("primary", "sm", "hidden sm:inline-flex")}
                >
                  <Plus className="h-4 w-4" strokeWidth={2.4} />
                  New brief
                </Link>
                <Link
                  to="/analyst"
                  aria-label="Start a new brief"
                  className={buttonStyles("primary", "icon", "sm:hidden")}
                >
                  <Plus className="h-4 w-4" strokeWidth={2.4} />
                </Link>
              </div>
            </div>
          </header>

          <main className="relative mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pb-20 lg:pt-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {createPortal(
        <AnimatePresence>
          {mobileOpen ? (
            <div className="fixed inset-0 z-[75] lg:hidden">
              <motion.div
                className="absolute inset-0 bg-ink-950/55 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                aria-hidden="true"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="absolute inset-y-0 left-0 w-[88%] max-w-[310px] overflow-y-auto border-r border-ink-200/70 bg-[#F9F9FC] px-5 py-6 shadow-lift dark:border-white/10 dark:bg-[#0C0C18]"
                aria-label="Mobile navigation"
              >
                <SidebarContent onNavigate={() => setMobileOpen(false)} />
              </motion.aside>
            </div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

export function DashboardFallbackButton() {
  return <Button variant="primary">Open workspace</Button>;
}
