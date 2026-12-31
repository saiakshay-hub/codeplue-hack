import { DOMAINS } from "../data/domains";
import type {
  AnswerValue,
  Brief,
  FeatureItem,
  PlanPhase,
  Project,
  TechItem,
} from "../types";
import {
  AI_ROLE_COPY,
  AI_ROLE_OPTIONS,
  RISK_MITIGATIONS,
  SUCCESS_METRICS,
  getQuestionSets,
} from "./mockAI";
import { formatList, lowerFirst, truncate, unique, uid, withIndefiniteArticle } from "./utils";

const TIMELINES: Record<string, [string, string, string, string]> = {
  "A weekend sprint (24-36 hrs)": ["Hours 0-6", "Hours 6-20", "Hours 20-30", "Hours 30-36"],
  "A 48-hour hackathon": ["Hours 0-10", "Hours 10-30", "Hours 30-42", "Hours 42-48"],
  "A one-week sprint": ["Days 1-2", "Days 3-5", "Day 6", "Day 7"],
  "A longer build (2+ weeks)": ["Week 1", "Week 2", "Week 3", "Final 72 hours"],
};

function getStr(answer: AnswerValue | undefined, fallback: string): string {
  return typeof answer === "string" && answer.trim() ? answer.trim() : fallback;
}

function getArr(answer: AnswerValue | undefined, fallback: string[]): string[] {
  return Array.isArray(answer) && answer.length > 0 ? answer : fallback;
}

function cleanEnd(value: string): string {
  return value.trim().replace(/[.!?]+$/, "");
}

function classifyTool(name: string): { category: string; reason: string } {
  const key = name.toLowerCase();
  if (/(openai|gemini|claude|anthropic|groq|ollama|llm|huggingface|mistral|cohere|ai|model)/.test(key)) {
    return {
      category: "AI & models",
      reason: "Existing comfort with this tool shortens prompt design and integration work.",
    };
  }
  if (/(react|next|vue|svelte|angular|typescript|javascript|flutter|swift|kotlin|frontend|tailwind|css)/.test(key)) {
    return {
      category: "Frontend",
      reason: "Team familiarity keeps interface iteration fast during the build window.",
    };
  }
  if (/(supabase|firebase|postgres|mongo|prisma|convex|appwrite|redis|node|express|fastapi|django|python|backend|api|sql)/.test(key)) {
    return {
      category: "Backend & data",
      reason: "A known data layer reduces setup risk and keeps persistence simple.",
    };
  }
  if (/(vercel|netlify|render|railway|cloudflare|fly|aws|azure|docker)/.test(key)) {
    return {
      category: "Deployment",
      reason: "A familiar deployment target means a public demo link with minimal friction.",
    };
  }
  return {
    category: "Team tools",
    reason: "A known tool in the stack, reducing setup risk and onboarding time.",
  };
}

function buildTechStack(
  answers: Record<string, AnswerValue>,
  platform: string,
  roleLabel: string,
  buildWindow: string,
): TechItem[] {
  const dataApproach = getStr(answers.data_privacy, "Synthetic or sample data only");
  const techInput = getStr(answers.tech_preferences, "");
  const custom = unique(
    techInput
      .split(/[,;\n]+/)
      .map((token) => token.trim())
      .filter(Boolean),
  ).slice(0, 5);

  const customItems: TechItem[] = custom.map((name) => {
    const info = classifyTool(name);
    return { id: uid("tech"), name, category: info.category, reason: info.reason };
  });

  const combined = custom.join(" ").toLowerCase();
  const defaults: TechItem[] = [];

  if (!/(react|next|vue|svelte|angular|flutter)/.test(combined)) {
    defaults.push({
      id: uid("tech"),
      name: "React + TypeScript",
      category: "Frontend",
      reason: "Component-driven UI with type safety for fast, confident iteration.",
    });
  }
  const hasStyling = /(tailwind|css|sass|chakra|mui|bootstrap)/.test(combined);
  if (!hasStyling) {
    defaults.push({
      id: uid("tech"),
      name: "Tailwind CSS",
      category: "UI & styling",
      reason: "Utility-first styling keeps every screen consistent and responsive under time pressure.",
    });
  }

  if (platform === "Mobile-first PWA") {
    defaults.push({
      id: uid("tech"),
      name: "PWA + Workbox",
      category: "Platform",
      reason: "Installable, offline-friendly shell with a native-feeling mobile flow.",
    });
  } else if (platform === "Browser extension") {
    defaults.push({
      id: uid("tech"),
      name: "Chrome Extension (Manifest V3)",
      category: "Platform",
      reason: "Puts the core workflow right where the user already works.",
    });
  } else if (platform === "Voice / chat interface") {
    defaults.push({
      id: uid("tech"),
      name: "Web Speech API + chat UI",
      category: "Platform",
      reason: "Adds voice input and a conversational surface without extra hardware.",
    });
  }

  if (!/(supabase|firebase|postgres|mongo|prisma|convex|appwrite|node|express|fastapi|django|sql)/.test(combined)) {
    defaults.push({
      id: uid("tech"),
      name: "Supabase",
      category: "Backend & data",
      reason: "Managed Postgres and storage let the team skip infrastructure and focus on the core loop.",
    });
  }

  if (!/(openai|gemini|claude|anthropic|groq|ollama|llm|huggingface|mistral|cohere)/.test(combined)) {
    const local = dataApproach === "User-provided data, processed locally";
    defaults.push({
      id: uid("tech"),
      name: local ? "Local / open-weight model" : "OpenAI or Gemini API",
      category: "AI & models",
      reason: local
        ? "Keeps sensitive input on the device while still powering the core synthesis step."
        : `Structured outputs for the ${roleLabel.toLowerCase()} step, wrapped with validation and fallbacks.`,
    });
  }

  if (!/(vercel|netlify|render|railway|cloudflare|fly|aws|azure)/.test(combined)) {
    defaults.push({
      id: uid("tech"),
      name: "Vercel",
      category: "Deployment",
      reason: "Preview builds and a public demo URL in minutes.",
    });
  }

  defaults.push({
    id: uid("tech"),
    name: dataApproach === "Synthetic or sample data only" ? "Curated synthetic demo dataset" : "Consent-first demo dataset",
    category: "Data",
    reason: `Fits ${lowerFirst(buildWindow)}: fast to seed, private by default, and repeatable on stage.`,
  });

  return [...customItems, ...defaults];
}

export function generateBrief(project: Project): Brief {
  const domain = DOMAINS[project.domain];
  const answers = project.answers ?? {};
  const title = project.title;
  const roleLabel = getStr(answers.ai_role, AI_ROLE_OPTIONS[0]).split(" - ")[0] || "Copilot";
  const roleLower = roleLabel.toLowerCase();
  const audience = getStr(answers.primary_user, domain.userOptions[0]);
  const platform = getArr(answers.platform, ["Responsive web app"])[0];
  const platformLower = lowerFirst(platform);
  const mustHaves = getArr(
    answers.must_haves,
    domain.features.slice(0, 3).map((feature) => feature.label),
  );
  const demoMoment = getStr(answers.demo_moment, domain.demoOptions[0]);
  const successMetric = getStr(answers.success_metric, SUCCESS_METRICS[1]);
  const buildWindow = getStr(answers.time_budget, "A 48-hour hackathon");
  const corePain = cleanEnd(getStr(answers.core_pain, domain.defaultPain));
  const risk = getStr(answers.biggest_risk, "Scope creep and time");
  const riskMitigation =
    RISK_MITIGATIONS[risk] ??
    "freeze the must-have feature list, timebox polish, and cut anything that does not serve the core demo moment.";

  const features: FeatureItem[] = mustHaves.map((label) => {
    const match = domain.features.find((feature) => feature.label === label);
    return {
      id: uid("feat"),
      title: label,
      description:
        match?.description ??
        `${label} is part of the core MVP loop and will be scoped during the first build sprint.`,
      priority: match ? match.priority : "Must-have",
    };
  });

  // Carry the requirements work forward: scope additions, exclusions, and locked decisions.
  const requirements = project.requirements;
  const featureTitles = new Set(features.map((feature) => feature.title.trim().toLowerCase()));
  const scopeIn = (requirements?.scope?.inScope ?? []).map((item) => item.trim()).filter(Boolean);
  const scopeOut = (requirements?.scope?.outOfScope ?? []).map((item) => item.trim()).filter(Boolean);
  const scopeExtras = scopeIn
    .filter((item) => {
      const key = item.toLowerCase();
      if (featureTitles.has(key)) return false;
      if (/\(primary surface\)$/i.test(item)) return false;
      if (/^AI [a-z]+: /i.test(item) || /^Signature demo:/i.test(item)) return false;
      return true;
    })
    .slice(0, 3);
  for (const label of scopeExtras) {
    features.push({
      id: uid("feat"),
      title: label,
      description: `${label} was added to the project scope on the requirements page and is committed as part of this build.`,
      priority: "Should-have",
    });
  }
  const lockedDecisions = (requirements?.confirmed ?? []).filter(
    (item) => item.origin !== "auto" && item.value.trim().length > 0,
  );
  const lockedLine = lockedDecisions.length
    ? ` Honor the locked requirements from day one: ${formatList(
        lockedDecisions
          .slice(0, 3)
          .map((item) => `${item.label} ("${truncate(cleanEnd(item.value), 150)}")`),
      )}.`
    : "";
  const outOfScopeLine = scopeOut.length
    ? ` Deliberately out of scope for this version: ${formatList(scopeOut.slice(0, 3))}. Keeping those out protects the core loop and the demo timeline.`
    : "";

  const problemStatement = [
    domain.problemFrame,
    `For ${lowerFirst(audience)}, the breaking point is concrete: ${corePain}.`,
    `Today, people make do with ${domain.existingGap}, leaning on ${domain.manualWorkaround}. That delay is expensive: it turns a solvable moment into a stressful one and hides the patterns that would make the next step obvious.`,
  ].join("\n\n");

  const aiCopy =
    AI_ROLE_COPY[roleLabel] ??
    "The AI turns messy input into a clear, reviewable result and explains the reasoning behind each suggestion.";
  const proposedSolution = [
    `${title} is a ${platformLower} that turns ${domain.inputDescription} into ${domain.outputValue}. ${aiCopy}`,
    `The first version concentrates on ${formatList(features.slice(0, 3).map((feature) => feature.title))}. Everything is designed around one memorable moment: ${lowerFirst(demoMoment)}. A user should be able to move from raw input to a result they can act on in under three minutes, with clear cues about what the AI did, why it suggested each step, and what to do next.${outOfScopeLine}`,
  ].join("\n\n");

  const objectives = [
    `Ship a working ${platformLower} within ${lowerFirst(buildWindow)} that helps ${lowerFirst(audience)} ${domain.outcomeVerb}.`,
    `Use AI as ${withIndefiniteArticle(roleLower)} to deliver ${domain.outputValue}, with outputs that are easy to inspect, correct, and trust.`,
    `Deliver a reliable "${demoMoment}" moment that judges can understand in under three minutes.`,
    `Generate credible evidence around ${lowerFirst(successMetric)} through a short usability test before judging.`,
  ];

  const targetAudience = [
    `Primary audience: ${lowerFirst(audience)}. ${domain.audienceDetail}`,
    `Secondary audience: ${lowerFirst(domain.secondaryAudience)} The MVP is designed to serve them without adding new features or diluting the core experience.`,
  ].join("\n\n");

  const techStack = buildTechStack(answers, platform, roleLabel, buildWindow);
  const timeline = TIMELINES[buildWindow] ?? TIMELINES["A 48-hour hackathon"];
  const extraFeatures = formatList(features.slice(2).map((feature) => feature.title));

  const implementationPlan: PlanPhase[] = [
    {
      id: uid("phase"),
      phase: "Phase 1 - Foundation & data",
      timeline: timeline[0],
      tasks: `Lock the golden-path journey for ${lowerFirst(audience)}, prepare the synthetic demo dataset, and scaffold the ${platformLower} shell with reusable components and a mocked AI service. Keep the data schema small and explicit so the team can move quickly.${lockedLine}`,
      deliverable: "Clickable shell, seeded demo data, and a frozen must-have feature list.",
    },
    {
      id: uid("phase"),
      phase: "Phase 2 - Core build",
      timeline: timeline[1],
      tasks: `Build ${formatList(features.slice(0, 2).map((feature) => feature.title))} first, then connect the ${roleLower} step end to end. To protect the demo, ${riskMitigation}`,
      deliverable: "Working end-to-end core loop on the golden path.",
    },
    {
      id: uid("phase"),
      phase: "Phase 3 - Intelligence & polish",
      timeline: timeline[2],
      tasks: `Round out ${extraFeatures || "the signature interaction"}, then tune loading, empty, and error states, and test the AI on at least ten realistic and adversarial inputs. Timebox visual polish so the demo flow stays stable.`,
      deliverable: "Polished, resilient MVP with deliberate edge-case handling.",
    },
    {
      id: uid("phase"),
      phase: "Phase 4 - Demo & submission",
      timeline: timeline[3],
      tasks: `Rehearse the "${demoMoment}" moment, capture a 60-second backup recording, and build the pitch around ${lowerFirst(successMetric)}. Confirm the submission checklist and assign one person to drive the live demo.`,
      deliverable: "Submission-ready brief, three-minute demo, backup recording, and pitch.",
    },
  ];

  const expectedOutcomes = [
    `A working ${platformLower} that takes ${lowerFirst(audience)} from ${domain.inputDescription} to ${domain.outputValue} in under three minutes.`,
    `A measurable improvement in ${lowerFirst(successMetric)} against a small baseline captured with 3-5 test users.`,
    `AI outputs that feel transparent and trustworthy, because users can see the evidence, edit the result, and recover from mistakes.`,
    `A credible, submission-ready package: a polished ${title} demo, a backup recording, and a brief that keeps the whole team aligned.`,
  ];

  const now = new Date().toISOString();
  return {
    title,
    tagline: domain.tagline,
    problemStatement,
    proposedSolution,
    objectives,
    targetAudience,
    features,
    techStack,
    implementationPlan,
    expectedOutcomes,
    generatedAt: now,
    updatedAt: now,
  };
}

export function briefFromProject(project: Project): Brief {
  return project.brief ?? generateBrief(project);
}

export function countBriefWords(brief: Brief): number {
  const text = [
    brief.title,
    brief.tagline,
    brief.problemStatement,
    brief.proposedSolution,
    ...brief.objectives,
    brief.targetAudience,
    ...brief.features.flatMap((feature) => [feature.title, feature.description]),
    ...brief.techStack.flatMap((item) => [item.name, item.reason]),
    ...brief.implementationPlan.flatMap((phase) => [phase.phase, phase.tasks, phase.deliverable]),
    ...brief.expectedOutcomes,
  ].join(" ");
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export { getQuestionSets };
