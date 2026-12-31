import { DOMAINS } from "../data/domains";
import type {
  AnswerValue,
  DomainKey,
  Project,
  Question,
  QuestionSet,
} from "../types";
import { lowerFirst, pickFrom, unique } from "./utils";

const DOMAIN_PATTERNS: Array<{ key: DomainKey; pattern: RegExp }> = [
  {
    key: "health",
    pattern:
      /\b(health|medical|patient|clinic|symptom|mental|wellness|therapy|therapist|nurse|doctor|medication|meds|caregiver|fitness|sleep|mood|diet|nutrition|diagnos|hospital|chronic|pain)\b/i,
  },
  {
    key: "education",
    pattern:
      /\b(learn|learning|study|student|exam|school|course|tutor|teach|teacher|lecture|homework|classroom|quiz|flashcard|education|university|college|bootcamp)\b/i,
  },
  {
    key: "climate",
    pattern:
      /\b(climate|carbon|waste|recycl|sustainab|emission|environment|compost|solar|green|eco|energy|food waste|leftover|pollution|biodivers)\b/i,
  },
  {
    key: "fintech",
    pattern:
      /\b(finance|fintech|budget|money|saving|savings|invest|income|expense|bank|salary|tax|gig worker|freelanc|crypto|spending|paycheck|payday|debt|loan)\b/i,
  },
  {
    key: "accessibility",
    pattern:
      /\b(accessib|disabil|blind|deaf|low vision|hearing|dyslex|neurodiverg|screen reader|sign language|mobility|inclusive|wheelchair|caption)\b/i,
  },
  {
    key: "community",
    pattern:
      /\b(community|civic|neighbor|local|city|volunteer|resident|nonprofit|mutual aid|public service|urban|neighborhood|neighbour|town|library)\b/i,
  },
  {
    key: "productivity",
    pattern:
      /\b(meeting|task|productiv|project manage|workflow|notes|calendar|email|focus|team|collaborat|deadline|schedul|todo|to-do|transcript|standup|workspace)\b/i,
  },
];

export const SUCCESS_METRICS = [
  "Time saved per task",
  "Faster decision or response",
  "Higher completion or adherence",
  "Better access for an underserved group",
];

export const AI_ROLE_OPTIONS = [
  "Analyzer - turns messy input into clear insight",
  "Copilot - drafts next steps for the user",
  "Automator - completes a task end to end",
  "Matchmaker - connects people or resources",
];

export const PLATFORM_OPTIONS = [
  "Responsive web app",
  "Mobile-first PWA",
  "Browser extension",
  "Voice / chat interface",
];

export const TEAM_SKILLS_OPTIONS = [
  "Frontend & UX",
  "AI / ML integration",
  "Backend & APIs",
  "Data & analytics",
  "Pitch & storytelling",
];

export const TIME_BUDGET_OPTIONS = [
  "A weekend sprint (24-36 hrs)",
  "A 48-hour hackathon",
  "A one-week sprint",
  "A longer build (2+ weeks)",
];

export const RISK_OPTIONS = [
  "AI output quality or reliability",
  "Data access and preparation",
  "Scope creep and time",
  "Demo stability on stage",
];

export const RISK_MITIGATIONS: Record<string, string> = {
  "AI output quality or reliability":
    "validate the AI step against a golden test set, surface confidence cues, and cache a reliable fallback result.",
  "Data access and preparation":
    "start with a small, curated synthetic dataset and build a loader that can swap in real data later.",
  "Scope creep and time":
    "freeze the must-have feature list, timebox polish, and cut anything that does not serve the core demo moment.",
  "Demo stability on stage":
    "pre-record the golden path, add a deterministic demo mode, and keep a local backup for every live dependency.",
};

export const AI_ROLE_COPY: Record<string, string> = {
  Analyzer:
    "The AI acts as an analyst: it turns messy input into structured insight and shows the evidence behind each conclusion.",
  Copilot:
    "The AI acts as a copilot: it drafts next steps for the user to review, edit, and approve before anything happens.",
  Automator:
    "The AI acts as an automator: it completes a bounded task end to end, with clear checkpoints where the user can intervene.",
  Matchmaker:
    "The AI acts as a matchmaker: it reads a messy request and surfaces the few options that genuinely fit, with reasons why.",
};

export const FOLLOW_UP_SUGGESTIONS = [
  "Make it more demo-friendly",
  "Narrow the MVP scope",
  "Strengthen the AI angle",
  "Sharpen the target user",
];

export function detectDomain(idea: string): DomainKey {
  const text = idea.toLowerCase();
  let best: { key: DomainKey; score: number } = { key: "generic", score: 0 };
  for (const { key, pattern } of DOMAIN_PATTERNS) {
    const matches = text.match(new RegExp(pattern.source, "gi"));
    const score = matches ? matches.length : 0;
    if (score > best.score) best = { key, score };
  }
  return best.key;
}

export function generateWorkingTitle(idea: string, domainKey: DomainKey): string {
  const domain = DOMAINS[domainKey];
  return pickFrom(domain.names, `${idea}:${domainKey}`);
}

export function generateQuestionSets(idea: string, domainKey: DomainKey): QuestionSet[] {
  const domain = DOMAINS[domainKey];
  const ideaCue = idea.trim().length > 0 ? "your idea" : "this concept";

  const setOne: QuestionSet = {
    id: "problem-people",
    title: "Problem & people",
    description: `Let's get concrete about who ${ideaCue} serves and what success looks like.`,
    icon: "target",
    questions: [
      {
        id: "primary_user",
        prompt: "Who feels this problem most acutely?",
        helper: "Pick the group with the most urgent, frequent need. You can refine the wording later.",
        type: "radio",
        options: domain.userOptions,
        required: true,
        requirementLabel: "Primary user",
        requirementCategory: "Audience",
      },
      {
        id: "core_pain",
        prompt: "Describe the single most painful moment in their current workflow.",
        helper: "One specific moment is more useful than a broad theme. Write it the way a user would describe it.",
        type: "text",
        placeholder: `e.g., ${domain.defaultPain}`,
        required: true,
        requirementLabel: "Core pain moment",
        requirementCategory: "Problem",
      },
      {
        id: "platform",
        prompt: "Where should the first version live?",
        helper: "Select every surface the MVP truly needs. Fewer surfaces usually means a stronger demo.",
        type: "checkbox",
        options: PLATFORM_OPTIONS,
        required: true,
        requirementLabel: "Primary product surface",
        requirementCategory: "Scope",
      },
      {
        id: "success_metric",
        prompt: "How will you prove the idea worked in a three-minute demo?",
        helper: "Choose the metric that best matches your demo story.",
        type: "select",
        options: SUCCESS_METRICS,
        placeholder: "Select a success metric",
        required: true,
        requirementLabel: "Success metric",
        requirementCategory: "Impact",
      },
    ],
  };

  const setTwo: QuestionSet = {
    id: "solution-demo",
    title: "Solution & demo",
    description: "Now shape the smallest version that delivers a memorable 'wow' moment.",
    icon: "sparkles",
    questions: [
      {
        id: "must_haves",
        prompt: "Which capabilities are non-negotiable for the MVP?",
        helper: "Pick 3-4. Ruthless focus beats a long feature list when build time is tight.",
        type: "checkbox",
        options: domain.features.map((feature) => feature.label),
        required: true,
        requirementLabel: "MVP capabilities",
        requirementCategory: "Scope",
      },
      {
        id: "ai_role",
        prompt: "What role should AI play in the product?",
        helper: "This shapes the solution narrative, the guardrails, and the build plan.",
        type: "radio",
        options: AI_ROLE_OPTIONS,
        required: true,
        requirementLabel: "AI role",
        requirementCategory: "Technology",
      },
      {
        id: "demo_moment",
        prompt: "What is the 'wow' moment judges should remember?",
        helper: "If judges remember only one moment from your demo, what should it be?",
        type: "radio",
        options: domain.demoOptions,
        required: true,
        requirementLabel: "Signature demo moment",
        requirementCategory: "Scope",
      },
      {
        id: "data_privacy",
        prompt: "How will you handle data responsibly in the prototype?",
        helper: "A simple, honest answer is enough for a hackathon prototype.",
        type: "select",
        options: [
          "Synthetic or sample data only",
          "User-provided data, processed locally",
          "Consent-first upload with clear deletion",
          "Public datasets with attribution",
        ],
        placeholder: "Select an approach",
        required: true,
        requirementLabel: "Data & privacy approach",
        requirementCategory: "Constraints",
      },
    ],
  };

  const setThree: QuestionSet = {
    id: "build-delivery",
    title: "Build & delivery",
    description: "Last stretch - let's make sure the team can actually ship and demo this.",
    icon: "hammer",
    questions: [
      {
        id: "team_skills",
        prompt: "What can your team confidently ship?",
        helper: "Select all the strengths you can rely on. The implementation plan will lean into them.",
        type: "checkbox",
        options: TEAM_SKILLS_OPTIONS,
        required: true,
        requirementLabel: "Team strengths",
        requirementCategory: "Constraints",
      },
      {
        id: "time_budget",
        prompt: "How much build time do you have before judging?",
        helper: "Be realistic - the implementation timeline adapts to this window.",
        type: "radio",
        options: TIME_BUDGET_OPTIONS,
        required: true,
        requirementLabel: "Build window",
        requirementCategory: "Constraints",
      },
      {
        id: "tech_preferences",
        prompt: "Any tools or APIs you already know you want to use?",
        helper: "Optional. Separate tools with commas - we'll fill the gaps with sensible defaults.",
        type: "text",
        placeholder: "e.g., React, Supabase, OpenAI API",
        required: false,
        requirementLabel: "Preferred technology",
        requirementCategory: "Technology",
      },
      {
        id: "biggest_risk",
        prompt: "What is the biggest risk to delivering a polished demo?",
        helper: "Naming the risk early makes the mitigation plan in your brief much stronger.",
        type: "select",
        options: RISK_OPTIONS,
        placeholder: "Select the biggest risk",
        required: true,
        requirementLabel: "Primary delivery risk",
        requirementCategory: "Constraints",
      },
    ],
  };

  return [setOne, setTwo, setThree];
}

export function getQuestionSets(
  project: Pick<Project, "idea" | "domain"> &
    Partial<Pick<Project, "agentWorkflow" | "agentQuestionSets">>,
): QuestionSet[] {
  if (project.agentWorkflow) return project.agentQuestionSets ?? [];
  return generateQuestionSets(project.idea, project.domain);
}

export function allQuestions(sets: QuestionSet[]): Question[] {
  return sets.flatMap((set) => set.questions);
}

function varyFollowUpReply(base: string[], pass: number, title: string): string {
  if (pass === 0) return base.join("\n");
  const rest = base.slice(2);
  const bullets = rest.filter((line) => line.startsWith("• "));
  if (bullets.length < 2) return base.join("\n");
  const rotated =
    pass === 1
      ? [...bullets.slice(1), ...bullets.slice(0, 1)]
      : [...bullets.slice(2), ...bullets.slice(0, 2)];
  const intro =
    pass === 1
      ? `Here's a second take on that for **${title}**, framed a little differently:`
      : `Let me come at this from another angle for **${title}**:`;
  const closing =
    pass === 1
      ? `Take whichever framing fits your concept best - and keep it close when the next question card appears in the chat.`
      : `Nothing here is locked in. When the next question card comes up, pick whatever matches this direction - or tell me what you'd change.`;
  return [intro, "", ...rotated, "", closing].join("\n");
}

export function generateAnalystReply(
  idea: string,
  domainKey: DomainKey,
  title?: string,
  variant = 0,
): string {
  const domain = DOMAINS[domainKey];
  const cleanIdea = idea.trim().replace(/\s+/g, " ");
  const shortIdea = cleanIdea.length > 150 ? `${cleanIdea.slice(0, 147).trimEnd()}...` : cleanIdea;
  const label = title ? ` on **${title}**` : "";
  const pass = ((variant % 3) + 3) % 3;

  const problem = `• **The real problem:** ${domain.problemFrame}`;
  const audience = `• **Who feels it first:** ${lowerFirst(domain.audienceShort)} - specifically, the person facing the moment you described: "${shortIdea}"`;
  const wedge = `• **The sharpest wedge:** ${domain.wedge}`;
  const watchOut = `• **Watch-out:** ${domain.watchOut}`;

  if (pass === 1) {
    return [
      `Here's a second pass${label}, this time framed around what could make or break it:`,
      "",
      watchOut,
      wedge,
      problem,
      audience,
      "",
      `Same 12 clarifying questions ahead - I'll ask them one at a time right here in the chat, and each answer tightens the requirements doc and the first draft of your brief. Let's take the first one.`,
    ].join("\n");
  }

  if (pass === 2) {
    return [
      `Let me reframe${label} from the judge's seat - what they need to believe in three minutes:`,
      "",
      audience,
      problem,
      watchOut,
      wedge,
      "",
      `I'll walk you through 12 short questions in this chat, grouped into 3 quick sets. Answer them in your own words and they become your requirements doc plus the opening draft of your brief. First question coming up.`,
    ].join("\n");
  }

  return [
    `I've got a first read${label}. Here's how I'm framing it:`,
    "",
    problem,
    audience,
    wedge,
    watchOut,
    "",
    `I've translated this into 12 clarifying questions across 3 short sets, and I'll ask them one at a time right here in the chat. They take about two minutes, and your answers become the requirements doc and the first draft of your brief. Let's start with the first one.`,
  ].join("\n");
}

export function generateFollowUpReply(
  idea: string,
  domainKey: DomainKey,
  userMessage: string,
  title: string,
  variant = 0,
): string {
  const domain = DOMAINS[domainKey];
  const message = userMessage.toLowerCase();
  const roleSentence = domain.wedge;
  const pass = ((variant % 3) + 3) % 3;
  let base: string[];

  if (/\b(scope|mvp|simple|small|narrow|focus|cut|reduce|smaller)\b/.test(message)) {
    base = [
      `Smart move. Narrowing scope is the highest-leverage decision you can make right now. Here is how I would cut it for **${title}**:`,
      "",
      `• **Keep the core loop:** ${domain.wedge}`,
      `• **Make one feature excellent:** Choose the single capability that proves ${domain.outputValue}, and treat everything else as a stretch goal.`,
      `• **Cut for the demo:** Remove any secondary dashboard, account settings, or integration that does not appear in your three-minute story.`,
      "",
      `When the MVP capabilities question card comes up, pick only the features that directly serve that loop. The brief's scope section will mirror that discipline.`,
    ];
  } else if (/\b(demo|pitch|judge|stage|story|wow|memorable|present)\b/.test(message)) {
    base = [
      `Let's design the demo backwards from the judges' memory. For **${title}**, build the story around one sharp before/after:`,
      "",
      `• **Open with the mess:** Show the painful status quo - ${domain.manualWorkaround} - for 20 seconds.`,
      `• **Show the magic:** ${domain.demoOptions[0]}. Narrate what the AI is doing and why the user can trust it.`,
      `• **Close with proof:** Tie the result to your success metric and name one thing you would validate next.`,
      "",
      `If a live call is risky, keep a cached golden-path result ready. A smooth backup beats a heroic recovery on stage.`,
    ];
  } else if (/\b(ai|model|llm|gpt|tech|stack|build|api|code|architecture)\b/.test(message)) {
    base = [
      `Good question. For a hackathon build of **${title}**, optimize for a reliable AI step over a fancy stack:`,
      "",
      `• **AI role:** ${AI_ROLE_COPY["Analyzer"]} Use structured JSON outputs so the interface never has to parse surprises.`,
      `• **Suggested stack:** React + TypeScript and Tailwind for the UI, a lightweight API route for model calls, and a hosted database only if you need persistence.`,
      `• **Guardrails:** ${domain.watchOut}`,
      "",
      `Add any tools your team already knows when the tech question card appears. I will fold them into the technology stack section, with a reason for each choice.`,
    ];
  } else if (/\b(user|audience|customer|people|persona|who)\b/.test(message)) {
    base = [
      `Tightening the audience will make every other decision easier. I would anchor **${title}** on one primary user:`,
      "",
      `• **Start narrow:** ${domain.userOptions[0]}. ${domain.audienceDetail}`,
      `• **Secondary user:** ${domain.secondaryAudience} Keep them in mind, but do not let their needs expand the MVP.`,
      `• **Test of clarity:** If you cannot name the exact moment they would open the product, the audience is still too broad.`,
      "",
      `Pick the closest option when the audience question card appears, and capture their breaking point in your own words in the next one.`,
    ];
  } else if (/\b(impact|metric|measure|success|roi|outcome|result)\b/.test(message)) {
    base = [
      `For **${title}**, I would measure one outcome and one guardrail metric:`,
      "",
      `• **Outcome:** Time saved, faster decisions, or higher completion - whichever matches ${domain.outputValue} best.`,
      `• **Guardrail:** Trust, such as the share of AI outputs users accept without editing, or how often they can explain why the suggestion was made.`,
      `• **Demo proof:** Capture a tiny baseline with 3-5 test users, then show the after number. Even a 2-minute manual-vs-assisted comparison is compelling.`,
      "",
      `Pick the metric that feels most honest to your demo, and we will thread it through the objectives and expected outcomes.`,
    ];
  } else if (/\b(accessib|inclusive|equity|language|disabil)\b/.test(message)) {
    base = [
      `Inclusive design makes the product stronger and the pitch more memorable. For **${title}**:`,
      "",
      `• **Design for the edges:** Keyboard navigation, visible focus states, readable contrast, and clear error messages should be in the MVP, not the backlog.`,
      `• **Offer more than one mode:** Let users read, listen, or step through the core result at their own pace where it fits the concept.`,
      `• **Co-design the story:** Mention who you tested with and what changed because of them. Judges remember evidence, not adjectives.`,
      "",
      `You can reflect this under data & privacy or team strengths, and add it as a requirement later.`,
    ];
  } else if (/\b(privacy|safe|ethic|risk|bias|trust|secur)\b/.test(message)) {
    base = [
      `Strong instinct - trust is part of the product, not a slide at the end. For **${title}**, keep it practical:`,
      "",
      `• **Data:** Use synthetic or sample data for the demo and never ask users to upload sensitive records just to prove the concept.`,
      `• **Transparency:** Show what the AI saw, what it concluded, and how confident it is. Let the user correct it.`,
      `• **Human fallback:** ${domain.watchOut}`,
      "",
      `Name your data approach and biggest risk as those question cards come up - both show up in the requirements document and brief.`,
    ];
  } else {
    base = [
      `Thanks - that sharpens the direction for **${title}**. Here is how I would translate your note into action:`,
      "",
      `• **Keep the anchor:** ${roleSentence}`,
      `• **Stay honest about the promise:** ${domain.watchOut}`,
      `• **Let it show up in the build:** Reflect this in your MVP capabilities and demo moment when you answer the question cards.`,
      "",
      `Ready when you are - I'll keep asking the clarifying questions right here in the chat, one at a time, and each answer locks these choices into your requirements.`,
    ];
  }

  return varyFollowUpReply(base, pass, title);
}

export function getDomainMeta(domainKey: DomainKey) {
  return DOMAINS[domainKey];
}

export function makeRequirementSeeds(domainKey: DomainKey) {
  const domain = DOMAINS[domainKey];
  return unique([
    `${domain.unresolvedExtra.label}`,
    "Data & access plan",
    "Demo day fallback",
  ]);
}

export function answerText(value: AnswerValue | undefined): string {
  if (Array.isArray(value)) return value.join(", ");
  return value ?? "";
}
