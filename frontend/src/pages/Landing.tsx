import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Download,
  FileText,
  ListChecks,
  Menu,
  MessageSquareText,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  X,
  Zap,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DOMAINS } from "../data/domains";
import { cn } from "../lib/utils";
import { Logo } from "../components/ui/Logo";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { buttonStyles } from "../components/ui/Button";

const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Features", href: "/#features" },
  { label: "Brief preview", href: "/#preview" },
];

const PROOF_STATS = [
  { value: "10 min", label: "From rough idea to structured brief" },
  { value: "8", label: "Editable sections in every brief" },
  { value: "12", label: "Clarifying questions across 3 sets" },
  { value: "100%", label: "Local-first — saved in your browser" },
];

const MARQUEE_ITEMS = [
  ...Object.values(DOMAINS).map((domain) => domain.label),
  "48-hour hackathons",
  "Weekend build sprints",
  "Demo day prep",
  "Pitch coaching",
];

const SECTION_LIST = [
  { n: "01", label: "Problem statement", detail: "Who feels the pain, and why it matters now." },
  { n: "02", label: "Proposed solution", detail: "The product, the AI's role, and the magic moment." },
  { n: "03", label: "Objectives", detail: "Measurable goals for the build window." },
  { n: "04", label: "Target audience", detail: "Primary users plus who else benefits." },
  { n: "05", label: "Features", detail: "Prioritised capabilities with plain-language descriptions." },
  { n: "06", label: "Technology stack", detail: "Tools and a reason for each choice." },
  { n: "07", label: "Implementation plan", detail: "Phased timeline with tasks and deliverables." },
  { n: "08", label: "Expected outcomes", detail: "The impact and proof your demo will deliver." },
];

const TESTIMONIALS = [
  {
    quote:
      "We walked in with a whiteboard full of chaos. Ten minutes later we had a brief that actually assigned work to people. The judges commented on how clear our scope was.",
    name: "Maya R.",
    role: "Designer · 48-hour hackathon regular",
    initials: "MR",
    tone: "bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200",
  },
  {
    quote:
      "The clarifying questions caught the one thing we had not decided: how the AI would explain itself. Answering that before building saved us hours on demo day.",
    name: "Daniel O.",
    role: "CS student · First-time hackathon builder",
    initials: "DO",
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200",
  },
  {
    quote:
      "I used to lose the first night writing a planning doc. Now I paste the PDF into our team chat and we start building before midnight.",
    name: "Priya S.",
    role: "Frontend engineer · Weekend builder",
    initials: "PS",
    tone: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-200",
  },
];

function useSectionScroll() {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.replace(/^#/, ""));
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.key]);
}

function LandingHeader() {
  const { projects } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-all duration-300",
        scrolled || open
          ? "border-ink-200/60 bg-[#F6F5FB]/85 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#080812]/85"
          : "border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo onClick={() => setOpen(false)} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Landing navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              to={link.href}
              className="rounded-full px-4 py-2 text-sm font-semibold text-ink-600 transition hover:bg-ink-100/70 hover:text-ink-950 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            to="/dashboard"
            className={buttonStyles("secondary", "sm", "hidden md:inline-flex")}
          >
            {projects.length > 0 ? "Open workspace" : "View dashboard"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/analyst"
            className={buttonStyles(
              "brand",
              "sm",
              "hidden bg-ink-950 shadow-[0_14px_30px_-14px_rgba(13,16,36,0.7)] hover:bg-ink-800 dark:bg-white dark:text-ink-950 dark:hover:bg-slate-100 sm:inline-flex",
            )}
          >
            Create Your Project Brief
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-200/80 bg-white text-ink-700 transition hover:bg-ink-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 lg:hidden"
          >
            {open ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-ink-200/60 bg-[#F6F5FB]/95 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#0A0A16]/95 lg:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-1 px-5 py-4 sm:px-8">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-2xl px-3 py-3 text-[15px] font-semibold text-ink-800 transition hover:bg-ink-100/70 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                >
                  {link.label}
                  <ArrowRight className="h-4 w-4 opacity-50" />
                </Link>
              ))}
              <div className="grid gap-2.5 pt-3 sm:grid-cols-2">
                <Link
                  to="/analyst"
                  onClick={() => setOpen(false)}
                  className={buttonStyles("brand", "md")}
                >
                  Create Your Project Brief
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className={buttonStyles("secondary", "md")}
                >
                  {projects.length > 0 ? "Open workspace" : "View dashboard"}
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function HeroMockup() {
  return (
    <div className="relative mx-auto mt-14 w-full max-w-6xl sm:mt-16">
      {/* Floating status chips */}
      <motion.div
        initial={{ opacity: 0, x: -16, y: 8 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="absolute -left-10 top-24 z-20 hidden animate-float items-center gap-2.5 rounded-2xl border border-ink-200/70 bg-white/95 px-3.5 py-2.5 shadow-card backdrop-blur dark:border-white/10 dark:bg-[#141423]/95 xl:flex"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-white">
          <CheckCircle2 className="h-4 w-4" />
        </span>
        <div className="text-left">
          <p className="text-xs font-bold text-ink-950 dark:text-white">Analysis complete</p>
          <p className="text-[10.5px] text-ink-400 dark:text-slate-500">Domain matched · 3 question sets</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 16, y: 8 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 0.65, duration: 0.5 }}
        className="absolute -right-8 bottom-24 z-20 hidden animate-float-slow items-center gap-2.5 rounded-2xl border border-ink-200/70 bg-white/95 px-3.5 py-2.5 shadow-card backdrop-blur dark:border-white/10 dark:bg-[#141423]/95 xl:flex"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white">
          <Download className="h-4 w-4" />
        </span>
        <div className="text-left">
          <p className="text-xs font-bold text-ink-950 dark:text-white">brief.pdf exported</p>
          <p className="text-[10.5px] text-ink-400 dark:text-slate-500">4 pages · submission-ready</p>
        </div>
      </motion.div>

      {/* Browser frame */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-[28px] border border-ink-200/80 bg-white/80 p-2 shadow-lift backdrop-blur dark:border-white/10 dark:bg-white/[0.04]"
      >
        <div className="overflow-hidden rounded-[22px] border border-ink-200/70 bg-[#FBFBFE] dark:border-white/[0.07] dark:bg-[#0C0C18]">
          {/* Window bar */}
          <div className="flex items-center gap-3 border-b border-ink-200/60 bg-white/70 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="mx-auto flex items-center gap-2 rounded-full border border-ink-200/70 bg-ink-50/70 px-3 py-1 font-mono text-[10px] text-ink-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              hackbrief.ai/analyst
            </div>
            <span className="hidden rounded-full bg-lime/50 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-900 dark:bg-lime/20 dark:text-lime sm:inline">
              Mock AI · Local
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
            {/* Chat side */}
            <div className="border-b border-ink-200/60 p-4 text-left dark:border-white/[0.06] sm:p-5 lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-bold text-ink-950 dark:text-white">Brief Analyst</p>
                  <p className="text-[10.5px] text-ink-400 dark:text-slate-500">AI thinking partner for hackathon teams</p>
                </div>
                <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                  35% ready
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                <div className="flex justify-end">
                  <div className="max-w-[86%] rounded-2xl rounded-tr-md bg-ink-950 px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed text-white dark:bg-white dark:text-ink-950">
                    An app that turns messy lecture notes into adaptive quizzes for students with ADHD.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                    <Sparkles className="h-3 w-3" />
                  </span>
                  <div className="rounded-2xl rounded-tl-md border border-ink-200/70 bg-white px-3.5 py-2.5 text-left shadow-sm dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="text-[12.5px] leading-relaxed text-ink-700 dark:text-slate-300">
                      This reads like an <span className="font-bold text-ink-950 dark:text-white">EdTech</span> project with a strong wedge: attention-aware practice, not another flashcard app.
                    </p>
                    <div className="mt-2.5 space-y-1.5">
                      {["Highlight the real problem", "Define the AI's role", "Lock the demo moment"].map((line) => (
                        <p key={line} className="flex items-center gap-2 text-[12px] text-ink-600 dark:text-slate-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-500 dark:bg-lime" />
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-brand-200/70 bg-brand-50/60 p-3.5 text-left dark:border-brand-400/20 dark:bg-brand-500/[0.08]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-brand-600 dark:text-brand-200">
                      Question card · 1 of 3
                    </p>
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[9px] font-semibold text-brand-700 dark:bg-white/10 dark:text-brand-200">
                      Radio
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] font-bold text-ink-950 dark:text-white">
                    Who feels this problem most acutely?
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {["Students with ADHD or dyslexia", "Teachers adapting lesson plans"].map((option, index) => (
                      <div
                        key={option}
                        className={cn(
                          "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[12px] font-medium",
                          index === 0
                            ? "border-brand-400 bg-white text-ink-950 dark:border-brand-400/60 dark:bg-white/[0.08] dark:text-white"
                            : "border-ink-200/70 bg-white/60 text-ink-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-3.5 w-3.5 items-center justify-center rounded-full border",
                            index === 0
                              ? "border-brand-500 bg-brand-500"
                              : "border-ink-300 dark:border-white/20",
                          )}
                        >
                          {index === 0 ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                        </span>
                        {option}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-ink-200/80 bg-white p-2 pl-3.5 dark:border-white/10 dark:bg-[#11111E]">
                <span className="flex-1 truncate text-[12px] text-ink-400 dark:text-slate-500">
                  Add context or challenge the scope...
                </span>
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 text-[12px] font-semibold text-white">
                  Submit
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </div>

            {/* Brief preview side */}
            <div className="relative bg-gradient-to-br from-brand-50/70 via-transparent to-lime/10 p-4 text-left dark:from-brand-500/[0.06] dark:to-lime/[0.03] sm:p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-ink-400 dark:text-slate-500">
                  Live brief preview
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Auto-saved
                </span>
              </div>

              <div className="mt-3 overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-card dark:border-white/[0.08] dark:bg-[#12121F]">
                <div className="h-1.5 bg-gradient-to-r from-brand-600 via-brand-400 to-lime" />
                <div className="p-4 sm:p-5">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-600 dark:text-brand-300">
                    Hackathon project brief
                  </p>
                  <div className="mt-2 flex items-start justify-between gap-3">
                    <h3 className="text-2xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white">
                      LumenLearn
                    </h3>
                    <span className="mt-1 shrink-0 rounded-full bg-ink-950 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-lime dark:bg-white/10">
                      Ready
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-[15px] italic text-ink-500 dark:text-slate-400">
                    Notes in. Adaptive practice out. Confidence unlocked.
                  </p>

                  <div className="mt-4 space-y-3.5">
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                        01 · Problem statement
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                        Students with ADHD lose hours re-reading notes that were never designed for how their attention actually works.
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                        02 · Proposed solution
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                        Paste lecture notes and get a five-minute adaptive quiz that notices where focus drops and reshapes the next question.
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                        03 · Must-have features
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {["Note-to-quiz generator", "Focus-aware pacing", "Explain-my-answer hints"].map((chip) => (
                          <span
                            key={chip}
                            className="rounded-full border border-ink-200/80 bg-ink-50/70 px-2.5 py-1 text-[10.5px] font-semibold text-ink-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                        06 · Tech stack
                      </p>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        {["React + TypeScript", "Supabase", "OpenAI API", "Vercel"].map((tool) => (
                          <span
                            key={tool}
                            className="flex items-center gap-1.5 rounded-lg border border-ink-200/70 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-ink-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-ink-200/60 pt-3.5 dark:border-white/[0.07]">
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-400 dark:text-slate-500">
                      8 sections · PDF ready
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white">
                      <Download className="h-3 w-3" />
                      Download PDF
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function SectionIntro({
  eyebrow,
  title,
  accent,
  description,
  align = "center",
  dark = false,
}: {
  eyebrow: string;
  title: ReactNode;
  accent?: string;
  description?: string;
  align?: "center" | "left";
  dark?: boolean;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-left")}>
      <p
        className={cn(
          "eyebrow",
          dark && "!text-lime",
          align === "center" && "justify-center",
        )}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-3 text-balance text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] sm:text-4xl lg:text-[44px]",
          dark ? "text-white" : "text-ink-950 dark:text-white",
        )}
      >
        {title}
        {accent ? (
          <>
            {" "}
            <span
              className={cn(
                "font-serif text-[1.1em] font-normal italic tracking-[-0.01em]",
                dark ? "text-lime" : "text-brand-600 dark:text-lime",
              )}
            >
              {accent}
            </span>
          </>
        ) : null}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 text-pretty text-[15px] leading-relaxed sm:text-base",
            align === "center" && "mx-auto",
            dark ? "text-slate-400" : "text-ink-500 dark:text-slate-400",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
  className,
  tone = "brand",
  children,
}: {
  icon: typeof Target;
  title: string;
  description: string;
  className?: string;
  tone?: "brand" | "lime" | "amber" | "emerald";
  children?: ReactNode;
}) {
  const tones: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300",
    lime: "bg-lime/40 text-ink-900 dark:bg-lime/15 dark:text-lime",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300",
  };
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "surface group relative flex flex-col overflow-hidden p-6 transition-shadow duration-300 hover:shadow-card sm:p-7",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand-100/60 opacity-60 blur-3xl transition-opacity group-hover:opacity-100 dark:bg-brand-500/10" />
      <div className="relative">
        <span className={cn("icon-tile !border-transparent", tones[tone])}>
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <h3 className="mt-4 text-lg font-bold tracking-tight text-ink-950 dark:text-white">{title}</h3>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-ink-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {children ? <div className="relative mt-5 flex-1">{children}</div> : null}
    </motion.article>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t border-ink-200/70 bg-white/50 dark:border-white/[0.07] dark:bg-white/[0.015]">
      <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500 dark:text-slate-400">
              The AI thinking partner that turns vague hackathon ideas into sharp requirements and
              submission-ready project briefs.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink-200/80 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-ink-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Local-first · No account needed
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
              Product
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/analyst" className="font-medium text-ink-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-200">
                  AI Analyst
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="font-medium text-ink-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-200">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/history" className="font-medium text-ink-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-200">
                  Project history
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
              Explore
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="font-medium text-ink-600 transition hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
              Start building
            </p>
            <p className="mt-4 text-sm leading-relaxed text-ink-500 dark:text-slate-400">
              Bring a rough idea. Leave with a brief your team can build from.
            </p>
            <Link to="/analyst" className={buttonStyles("brand", "sm", "mt-4")}>
              Create Your Project Brief
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-ink-200/60 pt-6 text-center sm:flex-row sm:text-left dark:border-white/[0.07]">
          <p className="text-xs text-ink-400 dark:text-slate-500">
            © {new Date().getFullYear()} HackBrief AI. Crafted for builders who ship.
          </p>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
            Idea → questions → requirements → brief → PDF
          </p>
        </div>
      </div>
    </footer>
  );
}

export function Landing() {
  useSectionScroll();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F6F5FB] text-ink-900 dark:bg-[#080812] dark:text-slate-100">
      <LandingHeader />

      <main>
        {/* HERO */}
        <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="grid-bg absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,black,transparent)]" />
            <div className="absolute -top-32 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-brand-300/30 blur-[120px] dark:bg-brand-600/20" />
            <div className="absolute right-[8%] top-40 h-72 w-72 animate-float-slow rounded-full bg-lime/40 blur-[100px] dark:bg-lime/10" />
            <div className="absolute left-[4%] top-[420px] h-72 w-72 animate-float rounded-full bg-[#9B6BFF]/20 blur-[100px] dark:bg-brand-500/10" />
          </div>

          <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mx-auto flex max-w-3xl flex-col items-center text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-ink-200/80 bg-white/80 py-1.5 pl-2 pr-4 text-xs font-semibold text-ink-600 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                AI hackathon brief generator
                <span className="hidden items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-300 min-[420px]:inline-flex">
                  <span className="h-1 w-1 rounded-full bg-emerald-500" />
                  Free & local-first
                </span>
              </span>

              <h1 className="mt-6 text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink-950 dark:text-white sm:text-6xl lg:text-[4.6rem]">
                From vague idea to{" "}
                <span className="relative inline-block">
                  <span className="font-serif text-[1.12em] font-normal italic tracking-[-0.02em] text-brand-600 dark:text-lime">
                    winning brief,
                  </span>
                  <svg
                    className="absolute -bottom-2 left-0 h-3 w-full text-lime dark:text-brand-500/70"
                    viewBox="0 0 300 14"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M4 10C58 3 128 2 296 7" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                  </svg>
                </span>{" "}
                in minutes.
              </h1>

              <p className="mt-7 max-w-2xl text-pretty text-[15.5px] leading-relaxed text-ink-500 dark:text-slate-400 sm:text-lg">
                HackBrief AI pressure-tests your hackathon idea through a sharp analyst chat,
                adaptive question cards, and a living requirements doc — then writes an editable,
                submission-ready project brief you can export as a PDF.
              </p>

              <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
                <Link
                  to="/analyst"
                  className={buttonStyles("brand", "lg", "group w-full sm:w-auto")}
                >
                  <Sparkles className="h-[18px] w-[18px]" />
                  Create Your Project Brief
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/#how-it-works"
                  className={buttonStyles("secondary", "lg", "w-full sm:w-auto")}
                >
                  See how it works
                  <ArrowDown className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] font-medium text-ink-500 dark:text-slate-400">
                {["No sign-up required", "Answers & briefs save automatically", "Download unlimited PDFs"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>

            <HeroMockup />
          </div>
        </section>

        {/* STATS STRIP */}
        <section className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45 }}
            className="surface grid grid-cols-2 gap-x-4 gap-y-6 p-6 sm:p-8 lg:grid-cols-4 lg:gap-0"
          >
            {PROOF_STATS.map((stat, index) => (
              <div
                key={stat.label}
                className={cn(
                  "text-center lg:px-6",
                  index > 0 && "lg:border-l lg:border-ink-200/70 dark:lg:border-white/[0.08]",
                  index === 1 && "border-l border-ink-200/70 dark:border-white/[0.08] lg:border-l",
                  index === 3 && "border-l border-ink-200/70 dark:border-white/[0.08] lg:border-l",
                )}
              >
                <p className="text-3xl font-extrabold tracking-[-0.04em] text-ink-950 dark:text-white sm:text-4xl">
                  {stat.value.includes("%") ? (
                    <>
                      <span className="text-gradient">{stat.value.replace("%", "")}</span>
                      <span className="text-gradient text-[0.6em]">%</span>
                    </>
                  ) : (
                    stat.value
                  )}
                </p>
                <p className="mx-auto mt-1.5 max-w-[190px] text-xs leading-relaxed text-ink-500 dark:text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </motion.div>
        </section>

        {/* MARQUEE */}
        <section className="mt-14 overflow-hidden py-2 sm:mt-20" aria-label="Hackathon tracks and use cases">
          <p className="text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.22em] text-ink-400 dark:text-slate-500">
            Built for every track, sprint, and 2 a.m. whiteboard session
          </p>
          <div className="relative mt-6 flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <div className="flex w-max animate-marquee items-center gap-3 pr-3 hover:[animation-play-state:paused]">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink-200/70 bg-white/70 px-4 py-2 text-[13px] font-semibold text-ink-600 dark:border-white/10 dark:bg-white/[0.035] dark:text-slate-300"
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", index % 3 === 0 ? "bg-brand-500" : index % 3 === 1 ? "bg-emerald-500" : "bg-amber-400")} />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="relative mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28">
          <SectionIntro
            eyebrow="Everything in one workspace"
            title="The thinking work, handled —"
            accent="so you can build."
            description="Most hackathon teams lose the first night to planning. HackBrief AI compresses that messy phase into a guided flow that feels like having a sharp PM and a ruthless editor on your team."
          />

          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={MessageSquareText}
              title="An AI analyst that pressure-tests your idea"
              description="Describe your idea in a sentence or two. The analyst detects the domain, frames the real problem, names the wedge, and flags the assumption most likely to sink your demo — then keeps answering follow-up questions in plain language."
              className="md:col-span-2"
            >
              <div className="grid gap-3 sm:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-2xl border border-ink-200/70 bg-white p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-600 text-white">
                      <Sparkles className="h-3 w-3" />
                    </span>
                    <span className="text-[11px] font-bold text-ink-700 dark:text-slate-200">Brief Analyst</span>
                    <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-brand-600 dark:bg-brand-500/15 dark:text-brand-200">
                      Analysis
                    </span>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-ink-600 dark:text-slate-300">
                    &ldquo;This is a <strong className="font-bold text-ink-950 dark:text-white">ClimateTech</strong> idea with a clear behaviour-change loop. Your riskiest assumption is that people will log waste consistently — so make logging a byproduct of something they already do.&rdquo;
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {["Try a follow-up", "Challenge scope", "Ask for a sharper pitch"].map((chip) => (
                      <span key={chip} className="rounded-full border border-ink-200/80 px-2.5 py-1 text-[10.5px] font-medium text-ink-500 dark:border-white/10 dark:text-slate-400">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-3 rounded-2xl bg-ink-950 p-4 text-white dark:border dark:border-white/10 dark:bg-[#0E0E1B]">
                  <div>
                    <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-lime">Detected signal</p>
                    <p className="mt-2 text-2xl font-extrabold tracking-tight">8 domains</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
                      Health, education, climate, fintech, community, productivity, accessibility, and general-purpose ideas.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.values(DOMAINS).slice(0, 6).map((domain) => (
                      <span key={domain.key} className="flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-extrabold text-ink-950" style={{ backgroundColor: domain.soft }}>
                        {domain.shortLabel.slice(0, 1)}
                      </span>
                    ))}
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 font-mono text-[9px] font-semibold text-slate-300">
                      +2
                    </span>
                  </div>
                </div>
              </div>
            </FeatureCard>

            <FeatureCard
              icon={ListChecks}
              title="Adaptive question cards"
              description="Twelve sharp questions in three sets — problem, demo, and delivery — with radio, checkbox, dropdown, and short-answer cards tailored to your domain."
              tone="amber"
            >
              <div className="space-y-2">
                {[
                  { label: "Who feels the pain most?", type: "Radio", done: true },
                  { label: "What must the demo prove?", type: "Select", done: true },
                  { label: "What could derail the build?", type: "Checkbox", done: false },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center gap-3 rounded-xl border border-ink-200/70 bg-white px-3 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        row.done ? "bg-emerald-500 text-white" : "border border-ink-300 dark:border-white/20",
                      )}
                    >
                      {row.done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                    <span className="flex-1 text-[12.5px] font-semibold text-ink-700 dark:text-slate-200">{row.label}</span>
                    <span className="font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-ink-400 dark:text-slate-500">{row.type}</span>
                  </div>
                ))}
              </div>
            </FeatureCard>

            <FeatureCard
              icon={ClipboardCheck}
              title="Requirements that stay alive"
              description="Every answer becomes a confirmed requirement. Open decisions sit beside them, ready to be resolved into the contract — and the scope statement updates as you edit."
              tone="emerald"
            >
              <div className="rounded-2xl border border-ink-200/70 bg-ink-50/60 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-bold text-ink-800 dark:text-slate-100">Requirements health</span>
                  <span className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">9 confirmed</span>
                </div>
                <div className="mt-2.5 flex gap-1">
                  {[1, 1, 1, 1, 1, 1, 1, 1, 1, 0.35, 0.35].map((fill, index) => (
                    <span
                      key={index}
                      className={cn("h-1.5 flex-1 rounded-full", fill === 1 ? "bg-emerald-500" : "bg-amber-400/70")}
                    />
                  ))}
                </div>
                <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-500 dark:text-slate-400">
                  9 decisions locked · 2 still open (data policy, offline demo mode)
                </p>
              </div>
            </FeatureCard>

            <FeatureCard
              icon={FileText}
              title="An editable 8-section brief"
              description="Problem, solution, objectives, audience, features, tech stack, implementation plan, and expected outcomes. Every word is yours to edit, and changes save as you type."
              className="md:col-span-2"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {SECTION_LIST.slice(0, 8).map((section) => (
                  <div
                    key={section.n}
                    className="flex items-center gap-2.5 rounded-xl border border-ink-200/70 bg-white px-3 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">{section.n}</span>
                    <span className="truncate text-[12.5px] font-semibold text-ink-800 dark:text-slate-200">{section.label}</span>
                    <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  </div>
                ))}
              </div>
            </FeatureCard>

            <FeatureCard
              icon={Download}
              title="A PDF worth submitting"
              description="Real jsPDF export with styled headings, feature cards, a tech table, phased plan cards, page numbers, and automatic page breaks — nothing gets clipped."
              tone="lime"
              className="md:col-span-2 lg:col-span-3"
            >
              <div className="grid items-center gap-5 sm:grid-cols-[1.2fr_0.8fr]">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    "Branded cover & section headings",
                    "Feature cards and a tech stack table",
                    "Phased implementation plan cards",
                    "Page numbers with automatic page breaks",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2.5 rounded-xl border border-ink-200/70 bg-white px-3 py-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span className="text-[12.5px] font-semibold text-ink-700 dark:text-slate-200">{item}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                      Export
                    </p>
                    <p className="mt-1 text-2xl font-extrabold leading-none tracking-tight text-ink-950 dark:text-white">
                      A4 · PDF
                    </p>
                    <p className="mt-1.5 text-[11.5px] font-medium text-ink-500 dark:text-slate-400">
                      Print-ready, every section
                    </p>
                  </div>
                  <div className="relative h-[118px] w-[92px] shrink-0">
                    <div className="absolute left-3 top-1 h-[112px] w-[80px] rotate-3 rounded-lg border border-ink-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#171728]" />
                    <div className="absolute left-0 top-0 h-[112px] w-[80px] -rotate-3 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-soft dark:border-white/10 dark:bg-[#12121F]">
                      <div className="h-1.5 bg-gradient-to-r from-brand-600 via-brand-400 to-lime" />
                      <div className="space-y-1.5 p-2.5">
                        <div className="h-2 w-10 rounded-full bg-brand-500" />
                        <div className="h-2.5 w-14 rounded-full bg-ink-900 dark:bg-slate-200" />
                        <div className="h-1.5 w-12 rounded-full bg-ink-200 dark:bg-white/15" />
                        <div className="mt-2 h-1 w-full rounded-full bg-ink-200 dark:bg-white/15" />
                        <div className="h-1 w-11/12 rounded-full bg-ink-200 dark:bg-white/15" />
                        <div className="h-1 w-4/5 rounded-full bg-ink-200 dark:bg-white/15" />
                        <div className="mt-2 grid grid-cols-2 gap-1">
                          <div className="h-4 rounded bg-brand-50 dark:bg-brand-500/15" />
                          <div className="h-4 rounded bg-brand-50 dark:bg-brand-500/15" />
                        </div>
                        <div className="h-1 w-10/12 rounded-full bg-ink-200 dark:bg-white/15" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FeatureCard>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FeatureCard
              icon={ShieldCheck}
              title="Local-first and private by design"
              description="No account, no backend, no waiting. Projects, answers, requirements, and briefs are stored in this browser with localStorage, so you can close the tab and resume exactly where you left off."
              tone="emerald"
            >
              <div className="flex flex-wrap gap-2">
                {["Autosaved drafts", "Resume anytime", "Works offline after load", "No credit card"].map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-200/70 bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {chip}
                  </span>
                ))}
              </div>
            </FeatureCard>

            <FeatureCard
              icon={Zap}
              title="Built to move at hackathon speed"
              description="Start from scratch or from a sample project. Quick idea starters, mock analyst replies in seconds, instant requirement rebuilds, and a PDF export that is always one click away."
              tone="amber"
            >
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-600 dark:text-slate-300">
                <Clock3 className="h-4 w-4 text-brand-500" />
                Average flow: idea → PDF in about 10 focused minutes
              </div>
            </FeatureCard>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="mx-auto w-full max-w-7xl scroll-mt-24 px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[36px] bg-ink-950 px-6 py-16 text-white shadow-lift dark:border dark:border-white/10 dark:bg-[#0B0B17] sm:px-10 sm:py-20 lg:px-14">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-600/35 blur-[100px]" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-lime/15 blur-[110px]" />
            <div className="grid-bg pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />

            <div className="relative">
              <SectionIntro
                dark
                eyebrow="How it works"
                title="Four steps to a brief"
                accent="you're proud to submit."
                description="No blank-page paralysis and no 3,000-word prompts. Just answer what the analyst asks and watch the document take shape."
              />

              <div className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="pointer-events-none absolute left-[12%] right-[12%] top-[52px] hidden h-px bg-gradient-to-r from-transparent via-white/20 to-transparent lg:block" aria-hidden="true" />
                {[
                  {
                    n: "01",
                    icon: MessageSquareText,
                    title: "Describe your idea",
                    body: "Type a rough, messy version of your hackathon idea. Vague is welcome — the analyst reads between the lines, detects the domain, and frames the real problem.",
                    tag: "~1 minute",
                  },
                  {
                    n: "02",
                    icon: ListChecks,
                    title: "Answer smart questions",
                    body: "Work through three sets of adaptive question cards about the problem, the demo moment, and the build. Submit each set and your requirements rebuild instantly.",
                    tag: "~5 minutes",
                  },
                  {
                    n: "03",
                    icon: ClipboardCheck,
                    title: "Lock your requirements",
                    body: "Review confirmed requirements, resolve open decisions, and refine the scope. Edit any line inline — everything stays traceable to your answers.",
                    tag: "~2 minutes",
                  },
                  {
                    n: "04",
                    icon: Download,
                    title: "Polish & export the PDF",
                    body: "Generate the eight-section brief, edit any wording, then download a print-ready PDF with professional headings, cards, and page numbers.",
                    tag: "~2 minutes",
                  },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <motion.div
                      key={step.n}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="relative rounded-3xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur transition-colors hover:border-white/20 hover:bg-white/[0.07] sm:p-6"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-glow">
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </span>
                        <span className="font-mono text-2xl font-extrabold tracking-tight text-white/20">{step.n}</span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold tracking-tight text-white">{step.title}</h3>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">{step.body}</p>
                      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-lime">
                        <Clock3 className="h-3 w-3" />
                        {step.tag}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/analyst" className={buttonStyles("lime", "lg", "w-full sm:w-auto")}>
                  <Sparkles className="h-[18px] w-[18px]" />
                  Create Your Project Brief
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/15 px-7 text-[15px] font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.06] sm:w-auto"
                >
                  Explore a sample workspace
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* BRIEF PREVIEW */}
        <section id="preview" className="relative mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
            >
              <SectionIntro
                align="left"
                eyebrow="Inside the brief"
                title="A brief that reads like"
                accent="your team wrote it."
                description="Not a generic AI essay. Every section is generated from your answers, your domain, and your constraints — then made fully editable so the final voice is yours."
              />

              <div className="mt-7 space-y-2.5">
                {SECTION_LIST.map((section) => (
                  <div key={section.n} className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-brand-500 dark:text-lime">{section.n}</span>
                    <p className="text-[13.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                      <span className="font-bold text-ink-950 dark:text-white">{section.label}.</span>{" "}
                      {section.detail}
                    </p>
                  </div>
                ))}
              </div>

              <Link to="/analyst" className={buttonStyles("brand", "lg", "group mt-8")}>
                Create Your Project Brief
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-brand-200/50 via-transparent to-lime/40 blur-2xl dark:from-brand-600/20 dark:to-lime/10" />
              <div className="relative overflow-hidden rounded-[28px] border border-ink-200/70 bg-white shadow-lift dark:border-white/[0.08] dark:bg-[#11111E]">
                <div className="h-2 bg-gradient-to-r from-brand-600 via-brand-400 to-lime" />
                <div className="p-6 sm:p-9">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-600 dark:text-brand-300">
                        Hackathon project brief
                      </p>
                      <h3 className="mt-2 text-3xl font-extrabold tracking-[-0.035em] text-ink-950 dark:text-white sm:text-4xl">
                        VitaPulse
                      </h3>
                      <p className="mt-1.5 font-serif text-lg italic text-ink-500 dark:text-slate-400">
                        Clearer health context, between visits.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ready to submit
                    </span>
                  </div>

                  <div className="mt-7 space-y-6">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">01</span>
                        <h4 className="text-sm font-bold text-ink-950 dark:text-white">Problem statement</h4>
                      </div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                        Care is often reactive and fragmented. For patients managing a recurring condition, a symptom flares at night and there is no quick, trusted way to decide what to do next — so small signals get lost until they become urgent.
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">02</span>
                        <h4 className="text-sm font-bold text-ink-950 dark:text-white">Proposed solution</h4>
                      </div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                        VitaPulse is a mobile-first PWA that turns a 20-second voice check-in into a structured symptom timeline. The AI surfaces likely patterns, explains the evidence, and nudges users toward the right level of care — always framed as a question for a clinician, never a diagnosis.
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">05</span>
                          <h4 className="text-sm font-bold text-ink-950 dark:text-white">Must-have features</h4>
                        </div>
                        <ul className="mt-2.5 space-y-2">
                          {[
                            ["Voice-to-timeline capture", "Must-have"],
                            ["Pattern & trigger insights", "Must-have"],
                            ["Smart red-flag guidance", "Should-have"],
                          ].map(([label, priority]) => (
                            <li key={label} className="flex items-center justify-between gap-2 rounded-xl border border-ink-200/70 bg-ink-50/50 px-3 py-2 text-[12px] font-semibold text-ink-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200">
                              {label}
                              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.1em] text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                                {priority}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">07</span>
                          <h4 className="text-sm font-bold text-ink-950 dark:text-white">Implementation plan</h4>
                        </div>
                        <ul className="mt-2.5 space-y-2.5">
                          {[
                            ["Hours 0-10", "Foundation & demo data"],
                            ["Hours 10-30", "Core voice-to-timeline loop"],
                            ["Hours 30-42", "Insights, polish & edge cases"],
                            ["Hours 42-48", "Demo rehearsal & backup video"],
                          ].map(([time, label]) => (
                            <li key={time} className="flex items-start gap-2.5 text-[12px] leading-snug">
                              <span className="mt-0.5 shrink-0 rounded-md bg-ink-950 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-lime dark:bg-white/10">
                                {time}
                              </span>
                              <span className="font-medium text-ink-600 dark:text-slate-300">{label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-brand-500 dark:text-lime">06</span>
                        <h4 className="text-sm font-bold text-ink-950 dark:text-white">Technology stack</h4>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {["React + TypeScript", "Tailwind CSS", "PWA + Workbox", "Supabase", "OpenAI API", "Vercel"].map((tool) => (
                          <span key={tool} className="inline-flex items-center gap-1.5 rounded-full border border-ink-200/80 bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-ink-200/60 pt-5 sm:flex-row sm:items-center dark:border-white/[0.07]">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-400 dark:text-slate-500">
                      8 sections · A4 · 4 pages · Generated with AI, refined by you
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-[12.5px] font-semibold text-white shadow-glow">
                      <FileText className="h-3.5 w-3.5" />
                      vitapulse-hackathon-brief.pdf
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Testimonials */}
          <div className="mt-20 grid gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <motion.figure
                key={testimonial.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: index * 0.07 }}
                className="surface flex flex-col p-6"
              >
                <div className="flex items-center justify-between">
                  <Quote className="h-6 w-6 text-brand-400 dark:text-brand-300" />
                  <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {[0, 1, 2, 3, 4].map((star) => (
                      <Star key={star} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
                <blockquote className="mt-4 flex-1 text-[13.5px] leading-relaxed text-ink-600 dark:text-slate-300">
                  &ldquo;{testimonial.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-ink-200/60 pt-4 dark:border-white/[0.07]">
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold", testimonial.tone)}>
                    {testimonial.initials}
                  </span>
                  <span>
                    <span className="block text-[13px] font-bold text-ink-950 dark:text-white">{testimonial.name}</span>
                    <span className="block text-[11.5px] text-ink-400 dark:text-slate-500">{testimonial.role}</span>
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-brand-700 via-brand-600 to-[#7C5CFF] px-6 py-14 text-center text-white shadow-lift sm:px-12 sm:py-20"
          >
            <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-lime/30 blur-[90px]" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#3B2AA8]/60 blur-[100px]" />
            <div className="dot-bg pointer-events-none absolute inset-0 opacity-[0.18]" />

            <div className="relative mx-auto max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-lime" />
                Your next hackathon starts with a clearer idea
              </span>
              <h2 className="mt-6 text-balance text-3xl font-extrabold leading-[1.06] tracking-[-0.04em] sm:text-5xl">
                Stop staring at a blank page.{" "}
                <span className="font-serif text-[1.12em] font-normal italic tracking-[-0.015em] text-lime">
                  Start shaping the brief.
                </span>
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-brand-100 sm:text-base">
                One rough sentence is enough to begin. In about ten minutes you will have confirmed
                requirements, a polished eight-section brief, and a PDF you can hand to judges,
                mentors, and teammates.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/analyst"
                  className={buttonStyles("lime", "lg", "group w-full sm:w-auto")}
                >
                  <Sparkles className="h-[18px] w-[18px]" />
                  Create Your Project Brief
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-7 text-[15px] font-semibold text-white backdrop-blur transition hover:border-white/40 hover:bg-white/[0.14] sm:w-auto"
                >
                  Open dashboard
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] font-medium text-brand-100">
                {["No account needed", "Saves to this browser", "Free PDF export"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
