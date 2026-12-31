import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Cpu,
  Download,
  FileText,
  FolderX,
  Layers3,
  Lightbulb,
  ListChecks,
  LockKeyhole,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DOMAINS } from "../data/domains";
import { countBriefWords } from "../lib/brief";
import { cn, formatDate, sleep, uid } from "../lib/utils";
import type { Brief as BriefType, FeatureItem, PlanPhase, TechItem } from "../types";
import { AutoTextarea } from "../components/ui/AutoTextarea";
import { Button, buttonStyles } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Modal } from "../components/ui/Modal";

const PRIORITIES: FeatureItem["priority"][] = ["Must-have", "Should-have", "Core", "Delight"];

const OUTLINE = [
  { id: "brief-problem", n: "01", label: "Problem statement" },
  { id: "brief-solution", n: "02", label: "Proposed solution" },
  { id: "brief-objectives", n: "03", label: "Objectives" },
  { id: "brief-audience", n: "04", label: "Target audience" },
  { id: "brief-features", n: "05", label: "Features" },
  { id: "brief-tech", n: "06", label: "Technology stack" },
  { id: "brief-plan", n: "07", label: "Implementation plan" },
  { id: "brief-outcomes", n: "08", label: "Expected outcomes" },
];

function prepareBrief(brief: BriefType, fallbackTitle: string): BriefType {
  const cleanTitle = brief.title.trim() || fallbackTitle.trim() || "Untitled Project";
  const cleanList = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
  return {
    ...brief,
    title: cleanTitle,
    tagline: brief.tagline.trim(),
    problemStatement: brief.problemStatement.trim(),
    proposedSolution: brief.proposedSolution.trim(),
    objectives: cleanList(brief.objectives),
    targetAudience: brief.targetAudience.trim(),
    features: brief.features
      .filter((feature) => feature.title.trim())
      .map((feature) => ({
        ...feature,
        title: feature.title.trim(),
        description: feature.description.trim(),
      })),
    techStack: brief.techStack
      .filter((item) => item.name.trim())
      .map((item) => ({
        ...item,
        name: item.name.trim(),
        category: item.category.trim() || "Team tools",
        reason: item.reason.trim(),
      })),
    implementationPlan: brief.implementationPlan
      .filter((phase) => phase.phase.trim())
      .map((phase) => ({
        ...phase,
        phase: phase.phase.trim(),
        timeline: phase.timeline.trim(),
        tasks: phase.tasks.trim(),
        deliverable: phase.deliverable.trim(),
      })),
    expectedOutcomes: cleanList(brief.expectedOutcomes),
  };
}

function serializeBrief(brief: BriefType): string {
  return JSON.stringify({ ...brief, updatedAt: "" });
}

function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-xs font-semibold text-ink-600 dark:text-slate-300"
    >
      {children}
    </label>
  );
}

function SectionCard({
  id,
  index,
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  icon: typeof Target;
  children: ReactNode;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.04 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="surface scroll-mt-24 overflow-hidden"
    >
      <div className="flex items-start gap-3.5 border-b border-ink-200/60 px-5 py-4 dark:border-white/[0.07] sm:px-6 sm:py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-ink-400 dark:text-slate-500">
            Section {String(index).padStart(2, "0")}
          </p>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-ink-950 dark:text-white">
            {title}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6 sm:py-6">{children}</div>
    </motion.section>
  );
}

function AddRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-300/80 px-4 py-3 text-[13px] font-semibold text-ink-500 transition hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-700 dark:border-white/15 dark:text-slate-400 dark:hover:border-brand-400/50 dark:hover:bg-brand-500/[0.08] dark:hover:text-brand-200"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink-100 text-ink-500 transition group-hover:bg-brand-600 group-hover:text-white dark:bg-white/10 dark:text-slate-300 dark:group-hover:bg-brand-500 dark:group-hover:text-white">
        <Plus className="h-3 w-3" strokeWidth={2.6} />
      </span>
      {label}
    </button>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

export function Brief() {
  const { id } = useParams();
  const {
    getProject,
    updateBrief,
    generateBriefFor,
    markExported,
    pushToast,
  } = useApp();
  const project = getProject(id);

  const [draft, setDraft] = useState<BriefType | null>(project?.brief ?? null);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [exporting, setExporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshOpen, setRefreshOpen] = useState(false);

  const aliveRef = useRef(true);
  const draftRef = useRef<BriefType | null>(draft);
  const hydratedIdRef = useRef<string | undefined>(project ? project.id : undefined);
  const lastSavedRef = useRef<string>(
    project?.brief ? serializeBrief(prepareBrief(project.brief, project.title)) : "",
  );
  draftRef.current = draft;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Hydrate the local draft whenever the routed project changes.
  useEffect(() => {
    const next = project?.brief ?? null;
    hydratedIdRef.current = project?.id;
    lastSavedRef.current = next ? serializeBrief(prepareBrief(next, project?.title ?? "")) : "";
    setDraft(next);
    setSaveState("saved");
    setExporting(false);
    setRefreshing(false);
    setRefreshOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Debounced autosave of the editable brief.
  useEffect(() => {
    if (!project || !draft) return;
    if (hydratedIdRef.current !== project.id) return;
    const normalized = prepareBrief(draft, project.title);
    const serialized = serializeBrief(normalized);
    if (serialized === lastSavedRef.current) {
      setSaveState("saved");
      return;
    }
    setSaveState("saving");
    const projectId = project.id;
    const timer = window.setTimeout(() => {
      updateBrief(projectId, normalized);
      lastSavedRef.current = serialized;
      setSaveState("saved");
    }, 550);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, project?.id, project?.brief, project?.title]);

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description="We couldn't find that project in this browser. It may have been deleted, or the link is from a different workspace."
          action={
            <Link to="/dashboard" className={buttonStyles("brand", "md")}>
              Back to dashboard
            </Link>
          }
          secondaryAction={
            <Link to="/analyst" className={buttonStyles("secondary", "md")}>
              Start a new idea
            </Link>
          }
        />
      </div>
    );
  }

  if (!project.brief || !draft) {
    const locked = project.step === "idea" || project.step === "questions";
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={locked ? LockKeyhole : FileText}
          title={locked ? "The brief unlocks after clarification" : "No brief generated yet"}
          description={
            locked
              ? `Finish the clarifying questions and review the requirements for "${project.title}" first. Once the requirements are confirmed, generating the brief takes one click.`
              : `"${project.title}" has confirmed requirements, but the brief has not been written yet. Generate it from the requirements page and it will appear here, fully editable and ready to export.`
          }
          action={
            locked ? (
              <Link to={`/analyst?project=${project.id}`} className={buttonStyles("brand", "md")}>
                <ListChecks className="h-4 w-4" />
                Continue clarifying
              </Link>
            ) : (
              <Link to={`/projects/${project.id}/requirements`} className={buttonStyles("brand", "md")}>
                <Sparkles className="h-4 w-4" />
                Go to requirements
              </Link>
            )
          }
          secondaryAction={
            <Link to="/dashboard" className={buttonStyles("secondary", "md")}>
              Back to dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const domain = DOMAINS[project.domain];
  const normalized = prepareBrief(draft, project.title);
  const words = countBriefWords(normalized);
  const readMinutes = Math.max(1, Math.round(words / 220));

  const updateField = <K extends keyof BriefType>(key: K, value: BriefType[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDownload = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await sleep(550);
      const current = draftRef.current;
      if (!current) return;
      const clean = prepareBrief(current, project.title);
      clean.updatedAt = new Date().toISOString();
      updateBrief(project.id, clean);
      lastSavedRef.current = serializeBrief(clean);
      setDraft(clean);
      setSaveState("saved");
      const { downloadBriefPdf } = await import("../lib/pdf");
      const result = downloadBriefPdf(clean);
      markExported(project.id);
      if (aliveRef.current) {
        pushToast(
          `PDF downloaded - ${result.pages} ${result.pages === 1 ? "page" : "pages"}, ready to submit.`,
        );
      }
    } catch {
      if (aliveRef.current) {
        pushToast("We couldn't generate the PDF. Please try again.", "error");
      }
    } finally {
      if (aliveRef.current) setExporting(false);
    }
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await sleep(950);
    const fresh = generateBriefFor(project.id);
    if (!aliveRef.current) return;
    if (fresh) {
      const next = prepareBrief(fresh, project.title);
      lastSavedRef.current = serializeBrief(next);
      setDraft(next);
      setSaveState("saved");
      setRefreshOpen(false);
      pushToast("Brief refreshed from your latest requirements.");
    }
    setRefreshing(false);
  };

  const handleTitleBlur = () => {
    if (!draft.title.trim()) {
      updateField("title", project.title);
    }
  };

  // Objectives / outcomes list helpers
  const updateList = (key: "objectives" | "expectedOutcomes", index: number, value: string) => {
    updateField(
      key,
      draft[key].map((item, i) => (i === index ? value : item)),
    );
  };
  const addListItem = (key: "objectives" | "expectedOutcomes") => {
    updateField(key, [...draft[key], ""]);
  };
  const removeListItem = (key: "objectives" | "expectedOutcomes", index: number) => {
    updateField(
      key,
      draft[key].filter((_, i) => i !== index),
    );
  };

  // Feature helpers
  const updateFeature = (featureId: string, patch: Partial<FeatureItem>) => {
    updateField(
      "features",
      draft.features.map((feature) =>
        feature.id === featureId ? { ...feature, ...patch } : feature,
      ),
    );
  };
  const addFeature = () => {
    updateField("features", [
      ...draft.features,
      { id: uid("feat"), title: "", description: "", priority: "Must-have" },
    ]);
  };
  const removeFeature = (featureId: string) => {
    updateField(
      "features",
      draft.features.filter((feature) => feature.id !== featureId),
    );
  };

  // Tech stack helpers
  const updateTech = (techId: string, patch: Partial<TechItem>) => {
    updateField(
      "techStack",
      draft.techStack.map((item) => (item.id === techId ? { ...item, ...patch } : item)),
    );
  };
  const addTech = () => {
    updateField("techStack", [
      ...draft.techStack,
      { id: uid("tech"), name: "", category: "Team tools", reason: "" },
    ]);
  };
  const removeTech = (techId: string) => {
    updateField(
      "techStack",
      draft.techStack.filter((item) => item.id !== techId),
    );
  };

  // Implementation plan helpers
  const updatePhase = (phaseId: string, patch: Partial<PlanPhase>) => {
    updateField(
      "implementationPlan",
      draft.implementationPlan.map((phase) =>
        phase.id === phaseId ? { ...phase, ...patch } : phase,
      ),
    );
  };
  const addPhase = () => {
    updateField("implementationPlan", [
      ...draft.implementationPlan,
      { id: uid("phase"), phase: "", timeline: "", tasks: "", deliverable: "" },
    ]);
  };
  const removePhase = (phaseId: string) => {
    updateField(
      "implementationPlan",
      draft.implementationPlan.filter((phase) => phase.id !== phaseId),
    );
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Link
          to={`/projects/${project.id}/requirements`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to requirements
        </Link>
        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <FileText className="h-3.5 w-3.5" />
              Project brief · {domain.label}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
              Your brief,{" "}
              <span className="font-serif text-[1.1em] font-normal italic tracking-[-0.01em] text-brand-600 dark:text-lime">
                ready to ship.
              </span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-500 dark:text-slate-400 sm:text-[15px]">
              Every section is editable and saves as you type. Polish the wording, sharpen the
              scope, then download a clean, submission-ready PDF.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setRefreshOpen(true)}
              disabled={exporting || refreshing}
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
              Refresh from requirements
            </Button>
            <Button
              variant="brand"
              size="lg"
              loading={exporting}
              onClick={() => void handleDownload()}
            >
              {exporting ? "Preparing PDF..." : "Download PDF"}
              {!exporting ? <Download className="h-4 w-4" /> : null}
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {/* Document cover */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[28px] bg-ink-950 p-6 text-white shadow-lift dark:border dark:border-white/10 dark:bg-[#10101E] sm:p-8 lg:p-10"
          >
            <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-brand-500/45 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />
            <div className="grid-bg pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-lime">
                  <span className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_0_4px_rgba(200,245,106,0.2)]" />
                  Hackathon project brief
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready to submit
                </span>
              </div>

              <div className="mt-8">
                <label
                  htmlFor="brief-title"
                  className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400"
                >
                  Project title
                </label>
                <input
                  id="brief-title"
                  value={draft.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  onBlur={handleTitleBlur}
                  maxLength={90}
                  placeholder={project.title}
                  className="mt-2 w-full rounded-lg border-b border-white/15 bg-transparent pb-2 text-3xl font-extrabold leading-[1.1] tracking-[-0.035em] text-white placeholder:text-slate-600 transition focus:border-lime/70 sm:text-4xl lg:text-[44px]"
                />
              </div>

              <div className="mt-6">
                <label
                  htmlFor="brief-tagline"
                  className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400"
                >
                  One-line pitch
                </label>
                <AutoTextarea
                  id="brief-tagline"
                  value={draft.tagline}
                  onChange={(event) => updateField("tagline", event.target.value)}
                  minHeight={34}
                  maxLength={180}
                  placeholder="A single sentence that makes someone want to try it."
                  className="mt-2 w-full rounded-lg border-b border-transparent bg-transparent pb-1.5 font-serif text-xl italic leading-snug text-slate-200 placeholder:text-slate-600 transition focus:border-lime/50 sm:text-[22px]"
                />
              </div>

              <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    `Generated ${formatDate(normalized.generatedAt)}`,
                    `${words} words`,
                    `${readMinutes} min read`,
                    "8 sections",
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate-300"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={saveState}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className={cn(
                      "inline-flex items-center gap-1.5 text-[11.5px] font-semibold",
                      saveState === "saved" ? "text-emerald-300" : "text-lime",
                    )}
                  >
                    {saveState === "saved" ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    ) : (
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-lime/30 border-t-lime" />
                    )}
                    {saveState === "saved" ? "All changes saved" : "Saving changes..."}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </motion.section>

          {/* 01 Problem */}
          <SectionCard
            id="brief-problem"
            index={1}
            title="Problem statement"
            subtitle="Who feels the pain, what breaks today, and why it matters now."
            icon={AlertCircle}
          >
            <FieldLabel htmlFor="brief-problem-input">The problem in plain language</FieldLabel>
            <AutoTextarea
              id="brief-problem-input"
              value={draft.problemStatement}
              onChange={(event) => updateField("problemStatement", event.target.value)}
              minHeight={150}
              placeholder="Describe the real-world problem your project addresses..."
              className="field py-3 text-[14px] leading-relaxed"
            />
          </SectionCard>

          {/* 02 Solution */}
          <SectionCard
            id="brief-solution"
            index={2}
            title="Proposed solution"
            subtitle="What you are building, how AI shows up, and the moment that makes it click."
            icon={Lightbulb}
          >
            <FieldLabel htmlFor="brief-solution-input">How the product solves it</FieldLabel>
            <AutoTextarea
              id="brief-solution-input"
              value={draft.proposedSolution}
              onChange={(event) => updateField("proposedSolution", event.target.value)}
              minHeight={170}
              placeholder="Explain your solution and the core experience..."
              className="field py-3 text-[14px] leading-relaxed"
            />
          </SectionCard>

          {/* 03 Objectives */}
          <SectionCard
            id="brief-objectives"
            index={3}
            title="Objectives"
            subtitle="What success looks like by the end of the build window."
            icon={Target}
          >
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {draft.objectives.map((objective, index) => (
                  <motion.div
                    key={index}
                    layout
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 font-mono text-[11px] font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                      {index + 1}
                    </span>
                    <AutoTextarea
                      value={objective}
                      onChange={(event) => updateList("objectives", index, event.target.value)}
                      minHeight={44}
                      aria-label={`Objective ${index + 1}`}
                      placeholder="Write a concrete, measurable objective..."
                      className="field flex-1 py-2.5 text-[13.5px] leading-relaxed"
                    />
                    <RemoveButton
                      label={`Remove objective ${index + 1}`}
                      onClick={() => removeListItem("objectives", index)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {draft.objectives.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-300/70 px-4 py-6 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
                  No objectives yet. Add one so the team knows what to aim for.
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <AddRowButton label="Add objective" onClick={() => addListItem("objectives")} />
            </div>
          </SectionCard>

          {/* 04 Audience */}
          <SectionCard
            id="brief-audience"
            index={4}
            title="Target audience"
            subtitle="The primary people you are building for, plus who else benefits."
            icon={Users}
          >
            <FieldLabel htmlFor="brief-audience-input">Who this is for</FieldLabel>
            <AutoTextarea
              id="brief-audience-input"
              value={draft.targetAudience}
              onChange={(event) => updateField("targetAudience", event.target.value)}
              minHeight={120}
              placeholder="Describe your primary and secondary audiences..."
              className="field py-3 text-[14px] leading-relaxed"
            />
          </SectionCard>

          {/* 05 Features */}
          <SectionCard
            id="brief-features"
            index={5}
            title="Features & functionalities"
            subtitle="The must-have capabilities that deliver the core demo moment."
            icon={Layers3}
          >
            <div className="space-y-3.5">
              <AnimatePresence initial={false}>
                {draft.features.map((feature, index) => (
                  <motion.div
                    key={feature.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="rounded-2xl border border-ink-200/70 bg-ink-50/50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white font-mono text-[10px] font-bold text-brand-600 shadow-sm dark:bg-white/10 dark:text-brand-200">
                        F{index + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_160px]">
                          <div>
                            <FieldLabel>Feature name</FieldLabel>
                            <input
                              value={feature.title}
                              onChange={(event) =>
                                updateFeature(feature.id, { title: event.target.value })
                              }
                              maxLength={70}
                              placeholder="e.g., Adaptive quiz generator"
                              className="field bg-white py-2.5 dark:bg-[#11111E]"
                            />
                          </div>
                          <div>
                            <FieldLabel>Priority</FieldLabel>
                            <select
                              value={feature.priority}
                              onChange={(event) =>
                                updateFeature(feature.id, {
                                  priority: event.target.value as FeatureItem["priority"],
                                })
                              }
                              className="field cursor-pointer bg-white py-2.5 dark:bg-[#11111E]"
                            >
                              {PRIORITIES.map((priority) => (
                                <option key={priority} value={priority}>
                                  {priority}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <FieldLabel>What it does</FieldLabel>
                          <AutoTextarea
                            value={feature.description}
                            onChange={(event) =>
                              updateFeature(feature.id, { description: event.target.value })
                            }
                            minHeight={48}
                            placeholder="Describe the capability in one or two clear sentences..."
                            className="field bg-white py-2.5 text-[13.5px] leading-relaxed dark:bg-[#11111E]"
                          />
                        </div>
                      </div>
                      <RemoveButton
                        label={`Remove feature ${index + 1}`}
                        onClick={() => removeFeature(feature.id)}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {draft.features.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-300/70 px-4 py-6 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
                  No features listed yet. Add the core capabilities of your MVP.
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <AddRowButton label="Add feature" onClick={addFeature} />
            </div>
          </SectionCard>

          {/* 06 Tech stack */}
          <SectionCard
            id="brief-tech"
            index={6}
            title="Technology stack"
            subtitle="The tools you will build with, and why each one earns its place."
            icon={Cpu}
          >
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {draft.techStack.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="rounded-2xl border border-ink-200/70 bg-ink-50/50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px]">
                          <div>
                            <FieldLabel>Tool or layer</FieldLabel>
                            <input
                              value={item.name}
                              onChange={(event) =>
                                updateTech(item.id, { name: event.target.value })
                              }
                              maxLength={50}
                              placeholder="e.g., Supabase"
                              className="field bg-white py-2.5 dark:bg-[#11111E]"
                            />
                          </div>
                          <div>
                            <FieldLabel>Category</FieldLabel>
                            <input
                              value={item.category}
                              onChange={(event) =>
                                updateTech(item.id, { category: event.target.value })
                              }
                              maxLength={30}
                              placeholder="e.g., Backend & data"
                              className="field bg-white py-2.5 dark:bg-[#11111E]"
                            />
                          </div>
                        </div>
                        <div>
                          <FieldLabel>Why it fits the build</FieldLabel>
                          <AutoTextarea
                            value={item.reason}
                            onChange={(event) =>
                              updateTech(item.id, { reason: event.target.value })
                            }
                            minHeight={44}
                            placeholder="Explain the reason in a sentence..."
                            className="field bg-white py-2.5 text-[13.5px] leading-relaxed dark:bg-[#11111E]"
                          />
                        </div>
                      </div>
                      <RemoveButton
                        label={`Remove ${item.name || `tool ${index + 1}`}`}
                        onClick={() => removeTech(item.id)}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {draft.techStack.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-300/70 px-4 py-6 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
                  No tools listed yet. Add the stack you plan to use.
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <AddRowButton label="Add tool" onClick={addTech} />
            </div>
          </SectionCard>

          {/* 07 Implementation plan */}
          <SectionCard
            id="brief-plan"
            index={7}
            title="Implementation plan"
            subtitle="A phased build schedule with clear deliverables for each step."
            icon={CalendarDays}
          >
            <div className="space-y-3.5">
              <AnimatePresence initial={false}>
                {draft.implementationPlan.map((phase, index) => (
                  <motion.div
                    key={phase.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="rounded-2xl border border-ink-200/70 bg-ink-50/50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-950 font-mono text-[10px] font-bold text-white dark:bg-white dark:text-ink-950">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px]">
                          <div>
                            <FieldLabel>Phase name</FieldLabel>
                            <input
                              value={phase.phase}
                              onChange={(event) =>
                                updatePhase(phase.id, { phase: event.target.value })
                              }
                              maxLength={70}
                              placeholder="e.g., Phase 1 - Foundation & data"
                              className="field bg-white py-2.5 dark:bg-[#11111E]"
                            />
                          </div>
                          <div>
                            <FieldLabel>Timeline</FieldLabel>
                            <input
                              value={phase.timeline}
                              onChange={(event) =>
                                updatePhase(phase.id, { timeline: event.target.value })
                              }
                              maxLength={28}
                              placeholder="e.g., Hours 0-10"
                              className="field bg-white py-2.5 dark:bg-[#11111E]"
                            />
                          </div>
                        </div>
                        <div>
                          <FieldLabel>Key tasks</FieldLabel>
                          <AutoTextarea
                            value={phase.tasks}
                            onChange={(event) =>
                              updatePhase(phase.id, { tasks: event.target.value })
                            }
                            minHeight={72}
                            placeholder="What gets done in this phase?"
                            className="field bg-white py-2.5 text-[13.5px] leading-relaxed dark:bg-[#11111E]"
                          />
                        </div>
                        <div>
                          <FieldLabel>Deliverable</FieldLabel>
                          <AutoTextarea
                            value={phase.deliverable}
                            onChange={(event) =>
                              updatePhase(phase.id, { deliverable: event.target.value })
                            }
                            minHeight={44}
                            placeholder="What is tangibly ready at the end of this phase?"
                            className="field bg-white py-2.5 text-[13.5px] leading-relaxed dark:bg-[#11111E]"
                          />
                        </div>
                      </div>
                      <RemoveButton
                        label={`Remove phase ${index + 1}`}
                        onClick={() => removePhase(phase.id)}
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {draft.implementationPlan.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-300/70 px-4 py-6 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
                  No phases yet. Break the build into a few timed milestones.
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <AddRowButton label="Add phase" onClick={addPhase} />
            </div>
          </SectionCard>

          {/* 08 Expected outcomes */}
          <SectionCard
            id="brief-outcomes"
            index={8}
            title="Expected outcomes"
            subtitle="The measurable impact and deliverables you will walk away with."
            icon={Trophy}
          >
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {draft.expectedOutcomes.map((outcome, index) => (
                  <motion.div
                    key={index}
                    layout
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </span>
                    <AutoTextarea
                      value={outcome}
                      onChange={(event) => updateList("expectedOutcomes", index, event.target.value)}
                      minHeight={44}
                      aria-label={`Expected outcome ${index + 1}`}
                      placeholder="Describe an outcome the demo or judging will prove..."
                      className="field flex-1 py-2.5 text-[13.5px] leading-relaxed"
                    />
                    <RemoveButton
                      label={`Remove outcome ${index + 1}`}
                      onClick={() => removeListItem("expectedOutcomes", index)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {draft.expectedOutcomes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-ink-300/70 px-4 py-6 text-center text-xs text-ink-400 dark:border-white/15 dark:text-slate-500">
                  No outcomes yet. Add what success will look like.
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <AddRowButton
                label="Add expected outcome"
                onClick={() => addListItem("expectedOutcomes")}
              />
            </div>
          </SectionCard>

          {/* In-flow download CTA */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35 }}
            className="surface flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-glow">
                <Download className="h-5 w-5" />
              </span>
              <div>
                <p className="eyebrow !text-emerald-600 dark:!text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Final step
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-ink-950 dark:text-white">
                  Happy with every section?
                </h2>
                <p className="mt-1 max-w-lg text-sm leading-relaxed text-ink-500 dark:text-slate-400">
                  Save your latest edits and export the full brief as a professionally formatted
                  PDF - with headings, feature cards, a tech table, and the phased build plan.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <Button
                variant="brand"
                size="lg"
                loading={exporting}
                onClick={() => void handleDownload()}
              >
                {exporting ? "Preparing PDF..." : "Download PDF"}
                {!exporting ? <Download className="h-4 w-4" /> : null}
              </Button>
              <span className="text-center text-[11px] text-ink-400 dark:text-slate-500 sm:text-right">
                A4 · Print-ready · Auto page breaks
              </span>
            </div>
          </motion.section>
        </div>

        {/* Side rail */}
        <aside className="space-y-4 xl:sticky xl:top-24">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="surface hidden p-5 xl:block"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
              On this page
            </p>
            <h2 className="mt-1 text-base font-bold tracking-tight text-ink-950 dark:text-white">
              Brief outline
            </h2>
            <nav className="mt-4 space-y-0.5" aria-label="Brief sections">
              {OUTLINE.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-white"
                >
                  <span className="font-mono text-[10px] font-semibold text-ink-400 transition group-hover:text-brand-500 dark:text-slate-500 dark:group-hover:text-lime">
                    {item.n}
                  </span>
                  {item.label}
                </button>
              ))}
            </nav>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="relative overflow-hidden rounded-3xl bg-ink-950 p-5 text-white dark:border dark:border-white/10 dark:bg-[#10101E]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-lime/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lime">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                  PDF · A4
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold tracking-tight">Export summary</h3>
              <dl className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "Words", value: words },
                  { label: "Sections", value: 8 },
                  { label: "Min read", value: readMinutes },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2.5"
                  >
                    <dt className="font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-slate-400">
                      {stat.label}
                    </dt>
                    <dd className="mt-0.5 text-lg font-extrabold leading-none tracking-tight text-white">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex items-center gap-1.5 text-[11.5px] text-slate-400">
                <Clock3 className="h-3.5 w-3.5" />
                Last saved{" "}
                {project.brief?.updatedAt ? formatDate(project.brief.updatedAt, true) : "just now"}
              </div>
              <Button
                variant="lime"
                size="md"
                loading={exporting}
                onClick={() => void handleDownload()}
                className="mt-4 w-full"
              >
                {exporting ? "Preparing PDF..." : "Download PDF"}
                {!exporting ? <Download className="h-4 w-4" /> : null}
              </Button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-slate-400">
                Your latest edits are saved automatically before export.
              </p>
              <button
                type="button"
                onClick={() => setRefreshOpen(true)}
                disabled={exporting || refreshing}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border border-white/10 px-3 py-2 text-[12px] font-semibold text-slate-300 transition hover:border-white/25 hover:bg-white/[0.05] hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
                Refresh from requirements
              </button>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                Refreshing rebuilds the brief from requirements and replaces manual edits here.
              </p>
            </div>
          </motion.section>
        </aside>
      </div>

      <Modal
        open={refreshOpen}
        onClose={() => {
          if (!refreshing) setRefreshOpen(false);
        }}
        title="Refresh the brief from requirements?"
        description={`This rebuilds all eight sections of "${project.title}" from your latest confirmed requirements, resolved decisions, and project scope.`}
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRefreshOpen(false)}
              disabled={refreshing}
            >
              Keep my edits
            </Button>
            <Button variant="brand" loading={refreshing} onClick={() => void handleRefresh()}>
              {refreshing ? "Rebuilding brief..." : "Refresh brief"}
              {!refreshing ? <RefreshCw className="h-4 w-4" /> : null}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 text-[13px] leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/[0.07] dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Any manual wording changes, added features, or plan tweaks you made on this page will be
            replaced by a fresh AI-generated draft. Your requirements, answers, and scope stay
            untouched.
          </p>
        </div>
      </Modal>
    </div>
  );
}
