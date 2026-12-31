import type { DomainKey } from "../types";

export interface DomainFeature {
  label: string;
  description: string;
  priority: "Must-have" | "Should-have" | "Delight";
}

export interface DomainInfo {
  key: DomainKey;
  label: string;
  shortLabel: string;
  accent: string;
  soft: string;
  names: string[];
  tagline: string;
  problemFrame: string;
  defaultPain: string;
  existingGap: string;
  manualWorkaround: string;
  wedge: string;
  watchOut: string;
  audienceDetail: string;
  secondaryAudience: string;
  userOptions: string[];
  features: DomainFeature[];
  demoOptions: string[];
  outOfScope: string[];
  unresolvedExtra: { label: string; detail: string; whyItMatters: string };
  inputDescription: string;
  outputValue: string;
  outcomeVerb: string;
  audienceShort: string;
}

export const DOMAINS: Record<DomainKey, DomainInfo> = {
  health: {
    key: "health",
    label: "Health & Wellbeing",
    shortLabel: "Health",
    accent: "#F43F5E",
    soft: "#FFE4E9",
    names: ["VitaPulse", "CareNest", "Wellara", "MediLume"],
    tagline: "Clearer health context, between visits.",
    problemFrame:
      "Care is often reactive and fragmented: people notice patterns only after they become urgent, and clinicians rarely see the full context between appointments.",
    defaultPain:
      "a symptom flares at night and there is no quick, trusted way to decide what to do next.",
    existingGap: "either generic symptom checkers or rushed appointments",
    manualWorkaround: "scattered notes, memory, and late-night search spirals",
    wedge:
      "Start with one daily ritual - a 20-second voice check-in that becomes a clear timeline - instead of trying to replace a health record.",
    watchOut:
      "Never imply a diagnosis. Frame every insight as a question to discuss with a clinician and keep a human in the loop.",
    audienceDetail:
      "They need a low-effort way to capture what is happening, spot patterns, and know when to escalate. Most tools assume users already know what data matters and have the patience to log it by hand.",
    secondaryAudience: "Caregivers and clinicians who need a quick, shared summary.",
    userOptions: [
      "Patients managing a recurring condition",
      "Family caregivers coordinating care",
      "Busy primary-care clinicians",
      "Clinic care coordinators",
    ],
    features: [
      {
        label: "Voice-to-timeline symptom capture",
        description:
          "A 20-second voice note is transcribed and structured into symptoms, triggers, timing, and severity.",
        priority: "Must-have",
      },
      {
        label: "Pattern & trigger insights",
        description:
          "The AI highlights likely patterns across recent entries and explains the evidence in plain language.",
        priority: "Must-have",
      },
      {
        label: "Smart red-flag guidance",
        description:
          "Clear, conservative prompts tell the user when to seek urgent care, with a nurse-line fallback always visible.",
        priority: "Must-have",
      },
      {
        label: "Doctor-ready summary",
        description:
          "One tap turns the timeline into a one-page summary the user can share at an appointment.",
        priority: "Should-have",
      },
      {
        label: "Gentle check-in reminders",
        description:
          "Opt-in nudges keep the daily ritual light and celebrate consistency without being pushy.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "A voice note becomes a clear timeline and insight in under 30 seconds",
      "A before/after comparison of a messy diary vs. a doctor-ready summary",
      "A red-flag moment that safely escalates with clear next steps",
      "A week of entries revealing a hidden trigger pattern",
    ],
    outOfScope: [
      "Diagnosis or treatment recommendations",
      "EHR and clinical system integrations",
      "Insurance claims or billing workflows",
    ],
    unresolvedExtra: {
      label: "Clinical safety review",
      detail:
        "Which clinician or medical source will sanity-check red-flag thresholds before the demo?",
      whyItMatters:
        "A lightweight review keeps safety claims credible and protects users.",
    },
    inputDescription: "messy voice notes and daily observations",
    outputValue: "a clear symptom timeline and next-step guidance",
    outcomeVerb: "understand their symptoms and act with confidence",
    audienceShort: "patients and caregivers",
  },
  education: {
    key: "education",
    label: "Education & Learning",
    shortLabel: "Education",
    accent: "#8B5CF6",
    soft: "#EDE7FF",
    names: ["LumenLearn", "MentorMint", "StudySprout", "SagePath"],
    tagline: "Learning that adapts to the learner.",
    problemFrame:
      "One-size-fits-all study tools leave learners with generic explanations, little feedback, and no clear view of what they actually understand.",
    defaultPain:
      "an exam is two days away and they cannot tell which concepts are truly shaky until it is too late.",
    existingGap: "static flashcard decks or expensive private tutoring",
    manualWorkaround: "re-reading notes, highlighting everything, and guessing what to practice",
    wedge:
      "Own one high-stakes moment - turning a page of notes into a five-minute diagnostic quiz - rather than becoming a full learning platform.",
    watchOut:
      "Avoid promising grades will improve. Focus on visible learning loops: diagnose, explain, practice, and re-check.",
    audienceDetail:
      "They want to study less passively and spend time where it moves the needle. Generic quiz generators miss the point unless they adapt to what each learner gets wrong and explain the gap simply.",
    secondaryAudience: "Tutors and instructors who want a fast read on where a group is stuck.",
    userOptions: [
      "University students in large lecture courses",
      "High-school learners preparing for exams",
      "Bootcamp learners upskilling for tech roles",
      "Tutors managing small groups",
    ],
    features: [
      {
        label: "Notes-to-quiz generator",
        description:
          "Paste or upload notes and get a short diagnostic quiz mapped to the key concepts.",
        priority: "Must-have",
      },
      {
        label: "Adaptive gap map",
        description:
          "A visual map shows mastered, shaky, and missing topics after every attempt.",
        priority: "Must-have",
      },
      {
        label: "Socratic explain-back tutor",
        description:
          "The AI asks follow-up questions and explains missed ideas in the learner's own context instead of giving away answers.",
        priority: "Must-have",
      },
      {
        label: "Five-minute review sprints",
        description: "Spaced, bite-sized review sessions target the weakest concepts first.",
        priority: "Should-have",
      },
      {
        label: "Confidence check & streaks",
        description:
          "Learners rate confidence before and after a sprint to make progress visible.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Paste messy notes and get a personalized quiz in under 30 seconds",
      "Watch the gap map update live after a wrong answer",
      "A before/after explain-back moment where the learner teaches the concept back",
      "A five-minute adaptive sprint that targets the learner's weakest topic",
    ],
    outOfScope: [
      "Full LMS or gradebook replacement",
      "High-stakes grading or accreditation",
      "District-wide content authoring",
    ],
    unresolvedExtra: {
      label: "Content & accuracy guardrails",
      detail:
        "Which subject will anchor the demo, and who will spot-check the AI's explanations for accuracy?",
      whyItMatters:
        "A narrow, verified subject keeps the demo credible and avoids embarrassing AI errors.",
    },
    inputDescription: "lecture notes and quick quiz answers",
    outputValue: "a personal gap map and a focused practice plan",
    outcomeVerb: "study with less guesswork",
    audienceShort: "students and learners",
  },
  climate: {
    key: "climate",
    label: "Climate & Sustainability",
    shortLabel: "Climate",
    accent: "#10B981",
    soft: "#DDF8EE",
    names: ["TerraLoop", "VerdantIQ", "EcoTrace", "CarbonKind"],
    tagline: "Small actions, measurable impact.",
    problemFrame:
      "People care about climate action but face a blur of vague tips, complex calculators, and no feedback on whether their choices actually matter.",
    defaultPain:
      "they want to cut waste this week but cannot tell which three actions will make the biggest difference in their own routine.",
    existingGap: "generic lists or dense carbon calculators that feel like homework",
    manualWorkaround: "guessing, spreadsheets, and forgotten intentions",
    wedge:
      "Pick one measurable behavior loop - like weekly food-waste tracking with a clear next action - and prove the behavior change.",
    watchOut:
      "Do not claim verified carbon savings without real data. Show assumptions clearly and call estimates what they are.",
    audienceDetail:
      "They want progress they can see without becoming a sustainability analyst. The product has to reduce effort, make the impact tangible, and turn a one-off intention into a repeatable habit.",
    secondaryAudience: "Campus sustainability teams and local community organizers.",
    userOptions: [
      "Climate-conscious households",
      "Campus sustainability teams",
      "Small food-service businesses",
      "Local community organizers",
    ],
    features: [
      {
        label: "Snap-and-log waste tracker",
        description: "A quick photo or short entry captures what was wasted, how much, and why.",
        priority: "Must-have",
      },
      {
        label: "Personal impact dashboard",
        description:
          "Weekly views translate entries into money, meals, and estimated emissions saved.",
        priority: "Must-have",
      },
      {
        label: "Smart next-action coach",
        description:
          "The AI suggests one realistic action based on the user's repeated patterns, not a generic checklist.",
        priority: "Must-have",
      },
      {
        label: "Campus or team challenges",
        description:
          "Shared goals and friendly leaderboards turn individual habits into collective momentum.",
        priority: "Should-have",
      },
      {
        label: "Low-waste meal rescue",
        description:
          "Leftover ingredients become three simple recipe ideas with estimated savings.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Snap a photo of leftovers and see a week of impact in under 30 seconds",
      "A before/after dashboard comparing two weeks of habits",
      "A personalized action plan generated from one week of entries",
      "A team challenge that updates live as waste is logged",
    ],
    outOfScope: [
      "Verified carbon accounting or audits",
      "Hardware sensor design and manufacturing",
      "Utility or municipal data integrations",
    ],
    unresolvedExtra: {
      label: "Impact assumptions",
      detail: "Which emission factors will you use for estimates, and where will you cite them?",
      whyItMatters: "Transparent assumptions make impact claims defensible in Q&A.",
    },
    inputDescription: "quick waste logs and a single photo",
    outputValue: "a weekly impact view and one realistic next action",
    outcomeVerb: "cut waste and see their impact",
    audienceShort: "households and campus teams",
  },
  fintech: {
    key: "fintech",
    label: "Finance & Fintech",
    shortLabel: "Fintech",
    accent: "#F59E0B",
    soft: "#FFF1D6",
    names: ["PennyPilot", "Ledgerly", "FinNudge", "ClearCoin"],
    tagline: "Confident money decisions, week by week.",
    problemFrame:
      "Financial guidance is either too generic to act on or locked behind advisors that most people cannot justify affording.",
    defaultPain:
      "income changes every week and they have no idea how much is safe to save, spend, or set aside for taxes.",
    existingGap: "budgeting apps that assume a steady paycheck or expensive one-off advice",
    manualWorkaround: "mental math, an overflowing spreadsheet, and end-of-month surprises",
    wedge:
      "Solve one recurring decision - how much to set aside this week from uneven income - and make the reasoning transparent.",
    watchOut:
      "Stay away from regulated advice and real money movement. Frame suggestions as educational scenarios and use synthetic transactions.",
    audienceDetail:
      "They do not need another dashboard of charts. They need a clear, explainable answer to a recurring money question, with a safety buffer that adapts when income changes.",
    secondaryAudience: "Freelance coaches and community finance mentors.",
    userOptions: [
      "Gig workers with irregular pay",
      "Freelancers and solo creators",
      "First-jobbers building savings habits",
      "Community finance coaches",
    ],
    features: [
      {
        label: "Income pulse forecast",
        description:
          "Upcoming income is projected from past deposits and known gigs, with a confidence range.",
        priority: "Must-have",
      },
      {
        label: "Weekly safe-to-save plan",
        description:
          "A clear number shows what to set aside for taxes, bills, and a buffer this week.",
        priority: "Must-have",
      },
      {
        label: "Explain-why money coach",
        description:
          "The AI answers what-if questions and shows the math behind every suggestion.",
        priority: "Must-have",
      },
      {
        label: "Goal micro-plans",
        description:
          "Users turn a buffer or savings goal into small weekly targets tied to real income.",
        priority: "Should-have",
      },
      {
        label: "Scenario simulator",
        description:
          "Sliders let users test a slow month or a big purchase before it happens.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Connect a sample income stream and get a safe-to-save plan in under 30 seconds",
      "A before/after look at a chaotic spreadsheet vs. a clear weekly plan",
      "A what-if scenario that updates the plan live",
      "A goal that becomes a realistic weekly target automatically",
    ],
    outOfScope: [
      "Moving real money or executing payments",
      "Regulated investment or tax advice",
      "Bank-grade KYC and account aggregation",
    ],
    unresolvedExtra: {
      label: "Compliance-safe framing",
      detail:
        "Which disclaimers and language guardrails will keep every AI response clearly educational?",
      whyItMatters:
        "Clear boundaries reduce regulatory risk and build trust with judges.",
    },
    inputDescription: "sample income and spending patterns",
    outputValue: "a weekly safe-to-save plan with plain-language reasoning",
    outcomeVerb: "plan ahead with uneven income",
    audienceShort: "gig workers and freelancers",
  },
  community: {
    key: "community",
    label: "Civic & Community",
    shortLabel: "Community",
    accent: "#0EA5E9",
    soft: "#DDF3FF",
    names: ["CivicLoop", "Neighborly", "CommonGround", "LocalLift"],
    tagline: "Stronger neighborhoods, one connection at a time.",
    problemFrame:
      "Local help and community information are scattered across group chats, noticeboards, and outdated websites, so people who need support rarely find it in time.",
    defaultPain:
      "a family needs after-school care or a last-minute ride and has to ask five different group chats to find one trustworthy answer.",
    existingGap: "fragmented group chats, flyers, and directories nobody maintains",
    manualWorkaround:
      "asking around, reposting the same question, and relying on a few well-connected neighbors",
    wedge:
      "Start with one repeated request - matching a need to a nearby person or service - and close the loop with a confirmed connection.",
    watchOut:
      "Do not become a generic social feed. Every feature should shorten the path from a real request to a trusted, local answer.",
    audienceDetail:
      "They need help that is nearby, current, and trustworthy. A useful community product reduces the effort of asking and makes it easy for neighbors and local organizations to respond.",
    secondaryAudience: "Local nonprofits, libraries, and neighborhood organizers.",
    userOptions: [
      "Residents in a dense urban neighborhood",
      "New parents and young families",
      "Local nonprofits and community centers",
      "Neighborhood volunteer coordinators",
    ],
    features: [
      {
        label: "Plain-language need finder",
        description:
          "A resident describes what they need in everyday words and gets a short list of relevant local options.",
        priority: "Must-have",
      },
      {
        label: "Trusted match cards",
        description:
          "Each result shows hours, distance, accessibility notes, and a freshness indicator so people can act confidently.",
        priority: "Must-have",
      },
      {
        label: "Warm handoff request",
        description:
          "One tap sends a clear request to a neighbor, volunteer, or organization and tracks the response.",
        priority: "Must-have",
      },
      {
        label: "Neighborhood pulse map",
        description:
          "A simple map surfaces current needs and offers without exposing private addresses.",
        priority: "Should-have",
      },
      {
        label: "Closed-loop follow-up",
        description:
          "A gentle check-in confirms whether the need was met and improves future matches.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Describe a real need in plain words and get trusted local options in under 30 seconds",
      "A before/after journey from scattered group chats to one confirmed connection",
      "A live match that updates as a new community offer is added",
      "A closed-loop follow-up showing that a real need was met",
    ],
    outOfScope: [
      "Official government service integration",
      "Emergency dispatch or crisis response",
      "Political campaigning or fundraising tools",
    ],
    unresolvedExtra: {
      label: "Trust & verification model",
      detail:
        "How will community listings be verified, and who removes stale or unsafe content?",
      whyItMatters:
        "Trust is the product. A simple verification and reporting plan keeps recommendations reliable.",
    },
    inputDescription: "a plain-language request from a resident",
    outputValue: "a short list of trusted local matches and a warm handoff",
    outcomeVerb: "find trusted local help without asking five group chats",
    audienceShort: "residents and local organizers",
  },
  productivity: {
    key: "productivity",
    label: "Work & Productivity",
    shortLabel: "Productivity",
    accent: "#6366F1",
    soft: "#E6E8FF",
    names: ["FlowNest", "TaskTide", "FocusFuse", "Momentum"],
    tagline: "Less busywork. More meaningful progress.",
    problemFrame:
      "Work is scattered across too many tools and meetings, so planning and status updates turn into a manual, repetitive chore that steals focus from real work.",
    defaultPain:
      "after every meeting, someone has to turn a messy transcript into owners, deadlines, and follow-ups by hand.",
    existingGap:
      "note-taking tools that stop at summaries or project suites that demand heavy setup",
    manualWorkaround:
      "copy-pasting between docs, task boards, and chat while decisions quietly slip through the cracks",
    wedge:
      "Own one painful transition - turning a meeting transcript into assigned, trackable next steps - before expanding into a full work OS.",
    watchOut:
      "Do not build another all-in-one workspace. Win by making one handoff dramatically faster and more reliable than doing it manually.",
    audienceDetail:
      "They value momentum over more features. The product has to remove a recurring chore, fit into the tools they already use, and make every AI-generated action easy to verify before it is committed.",
    secondaryAudience:
      "Operations leads and project managers who need a lightweight view of commitments.",
    userOptions: [
      "Hybrid product teams",
      "Freelancers juggling multiple clients",
      "Agency project managers",
      "Operations leads at startups",
    ],
    features: [
      {
        label: "Transcript-to-actions extractor",
        description:
          "Meeting notes become structured decisions, owners, and due dates with source links for every item.",
        priority: "Must-have",
      },
      {
        label: "One-click commitment sync",
        description:
          "Users review and push approved next steps to their existing task tool or calendar.",
        priority: "Must-have",
      },
      {
        label: "Stale commitment nudges",
        description:
          "A gentle digest surfaces blocked or overdue items before they become surprises.",
        priority: "Must-have",
      },
      {
        label: "Weekly focus brief",
        description:
          "A Monday summary connects priorities, meetings, and open commitments in one view.",
        priority: "Should-have",
      },
      {
        label: "Follow-up draft assistant",
        description: "The AI drafts a concise follow-up message tailored to each owner.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Paste a messy transcript and get owned next steps in under 30 seconds",
      "A before/after look at a 40-minute manual follow-up vs. a two-minute review",
      "A live extraction that catches a hidden commitment nobody noticed",
      "A weekly focus brief generated from scattered commitments",
    ],
    outOfScope: [
      "Full enterprise admin and permissions suite",
      "Billing, payroll, or HR workflows",
      "Native desktop app development",
    ],
    unresolvedExtra: {
      label: "Integration & fallback plan",
      detail:
        "Which task tool will the demo sync with, and how will you show the flow if the integration is unavailable?",
      whyItMatters:
        "A reliable integration or a convincing fallback keeps the core promise intact on stage.",
    },
    inputDescription: "messy meeting transcripts and follow-up messages",
    outputValue: "owned next steps, deadlines, and a clean follow-up",
    outcomeVerb: "turn meetings into follow-through",
    audienceShort: "busy teams and operators",
  },
  accessibility: {
    key: "accessibility",
    label: "Accessibility & Inclusion",
    shortLabel: "Accessibility",
    accent: "#EC4899",
    soft: "#FFE4F1",
    names: ["OpenEar", "SenseBridge", "ClearPath", "Accessly"],
    tagline: "Designed for everyone, from day one.",
    problemFrame:
      "Digital services are still designed for the average user, leaving people with disabilities to adapt, improvise, or give up.",
    defaultPain:
      "a routine form or appointment booking takes three times longer because the interface does not fit how they read, hear, or navigate.",
    existingGap: "buried accessibility settings or tools that only solve one narrow task",
    manualWorkaround: "asking for help, avoiding online services, and juggling several assistive tools",
    wedge:
      "Solve one high-friction everyday task end to end - such as understanding a confusing letter or form - and measure the time and confidence gained.",
    watchOut:
      "Co-design with the people you are building for. Avoid inspiration-porn framing and test with real assistive technology whenever possible.",
    audienceDetail:
      "They want independence, not workarounds. A strong product respects existing assistive tools, gives users control over how content is presented, and reduces effort without drawing attention to the disability.",
    secondaryAudience:
      "Caregivers, support workers, and accessibility champions in organizations.",
    userOptions: [
      "People with low vision or reading difficulties",
      "Deaf and hard-of-hearing users",
      "People with motor or dexterity impairments",
      "Support workers and accessibility champions",
    ],
    features: [
      {
        label: "Adaptive content simplifier",
        description:
          "Confusing text is rewritten at the user's preferred reading level and format.",
        priority: "Must-have",
      },
      {
        label: "Multi-modal output",
        description:
          "Every result can be read aloud, captioned, or shown in a high-contrast view.",
        priority: "Must-have",
      },
      {
        label: "Guided task assistant",
        description:
          "The AI breaks a complex task into small, confirmable steps with an always-available undo.",
        priority: "Must-have",
      },
      {
        label: "Personal accessibility profile",
        description:
          "Preferred pacing, input method, and reading settings follow the user across tasks.",
        priority: "Should-have",
      },
      {
        label: "Share-with-support card",
        description:
          "Users can hand a concise summary to a trusted helper without sharing their whole session.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Turn a confusing letter into a clear, read-aloud plan in under 30 seconds",
      "A side-by-side before/after of an inaccessible form vs. a guided flow",
      "A live switch between voice, captions, and high-contrast modes",
      "A handoff card that helps a support worker resolve a task faster",
    ],
    outOfScope: [
      "Certified accessibility audits or legal compliance",
      "Custom assistive hardware",
      "Medical or diagnostic assessments",
    ],
    unresolvedExtra: {
      label: "Co-design & testing plan",
      detail: "Which users or accessibility advocates will test the prototype before the demo?",
      whyItMatters:
        "Lived-experience feedback keeps the product respectful and genuinely useful.",
    },
    inputDescription: "confusing text, forms, and user preferences",
    outputValue: "a clear, multi-modal path to complete the task",
    outcomeVerb: "handle everyday tasks independently",
    audienceShort: "people with disabilities and their support networks",
  },
  generic: {
    key: "generic",
    label: "AI & General Purpose",
    shortLabel: "General",
    accent: "#6A58F7",
    soft: "#E9E5FF",
    names: ["NovaSpark", "Kitewire", "Orbitly", "SignalNest"],
    tagline: "From messy inputs to confident next steps.",
    problemFrame:
      "The people closest to the problem are often stuck with a manual, fragmented workflow that turns a simple goal into a series of avoidable chores.",
    defaultPain:
      "the same repetitive task has to be pieced together by hand across several tools, with no clear signal about what to do next.",
    existingGap: "general-purpose tools that were never designed for this specific workflow",
    manualWorkaround:
      "copy-pasting between apps, keeping mental notes, and starting from scratch each time",
    wedge:
      "Pick one narrow, high-frequency job to be done and nail the full loop from messy input to a result the user can act on immediately.",
    watchOut:
      "Keep the scope painfully small. A reliable single workflow beats a broad platform that only half-works on demo day.",
    audienceDetail:
      "They want a faster, clearer way to get a recurring job done. The winning experience will feel obvious within the first 30 seconds and trustworthy enough to use again.",
    secondaryAudience: "Team leads or organizers who support the primary audience.",
    userOptions: [
      "Busy individuals handling this task weekly",
      "Small teams coordinating the workflow",
      "Community organizers supporting the audience",
      "Operations staff who own the process",
    ],
    features: [
      {
        label: "Guided input capture",
        description:
          "A structured, low-friction way to collect the messy inputs the workflow depends on.",
        priority: "Must-have",
      },
      {
        label: "AI-powered synthesis",
        description:
          "The core engine turns raw input into a concise, explainable result with suggested next steps.",
        priority: "Must-have",
      },
      {
        label: "Actionable output & export",
        description:
          "Results are easy to review, adjust, and share in the format people already use.",
        priority: "Must-have",
      },
      {
        label: "History & smart templates",
        description: "Saved runs and reusable starting points make repeat tasks faster.",
        priority: "Should-have",
      },
      {
        label: "Progress pulse",
        description: "A lightweight view shows usage, time saved, and follow-through.",
        priority: "Delight",
      },
    ],
    demoOptions: [
      "Raw input becomes a polished, actionable result in under 30 seconds",
      "A before/after comparison with the manual workflow",
      "A live run on an unexpected real-world example",
      "An export or share moment that completes the loop",
    ],
    outOfScope: [
      "Enterprise admin and permissions",
      "Native mobile app development",
      "A full marketplace of third-party integrations",
    ],
    unresolvedExtra: {
      label: "Workflow validation",
      detail:
        "Which three real users will test the core flow before the demo, and what will you watch them do?",
      whyItMatters:
        "Watching real users complete the core job is the fastest way to catch hidden friction.",
    },
    inputDescription: "messy, unstructured inputs",
    outputValue: "a clear, structured result with next steps",
    outcomeVerb: "get from raw input to a confident next step",
    audienceShort: "the people doing this work today",
  },
};

export const DOMAIN_LIST: DomainInfo[] = Object.values(DOMAINS);
