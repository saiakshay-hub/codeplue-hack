# HackBrief AI — AI Hackathon Brief Generator

A frontend template for turning a rough hackathon idea into a structured, submission-ready project brief.

The AI Analyst chats with you, asks 12 clarifying questions (radio, checkbox, dropdown, and text) one at a time in a single conversation, and turns your answers into a confirmed requirements document and a downloadable project brief PDF.

## Features

- **Conversational AI Analyst** — idea → analysis → 12 in-chat clarifying questions → follow-ups → final confirmation.
- **Editable conversation** — edit your idea, edit follow-up messages, or edit any submitted answer in place and watch the requirements and confirmation refresh.
- **Regenerate, copy, and follow-up** — every AI response can be regenerated with varied wording, copied to the clipboard, or challenged with a follow-up at any time.
- **Requirements workspace** — auto-derived requirements, manual edits, and open decisions that update as answers change.
- **Editable project brief** — inline-editable brief sections with live preview and progress tracking.
- **PDF export** — multi-page, submission-ready PDF with page numbers and footers (generated in the browser with jsPDF).
- **Project history & dashboard** — all projects, activity feed, search/filter, rename, delete, and restore sample projects.
- **Local-first** — everything is saved to the browser's `localStorage`; no account, backend, or API keys required.
- **Dark / light theme** and responsive layout down to mobile widths.

## Tech stack

- React 18 + TypeScript (strict)
- Vite 6
- Tailwind CSS 3 (`darkMode: "class"`)
- Framer Motion
- Lucide React icons
- React Router 6
- jsPDF
- Self-hosted fonts via Fontsource (Plus Jakarta Sans, Instrument Serif, JetBrains Mono)

> The AI is a deterministic in-browser mock (`src/lib/mockAI.ts`, `src/lib/conversation.ts`) — no external API calls are made.

## Getting started

```bash
npm install
npm run dev      # start the dev server at http://localhost:5173
npm run build    # type-check and build for production into dist/
npm run preview  # preview the production build
```

Requires Node.js 18+ (developed on Node 22).

## Project structure

```
├── public/                  # Static assets (favicon)
├── src/
│   ├── components/
│   │   ├── analyst/         # Chat messages, typing bubble, in-chat question card
│   │   ├── dashboard/       # Project cards, activity feed
│   │   ├── layout/          # App shell, sidebar, mobile navigation
│   │   ├── questions/       # Shared AnswerInput (radio/checkbox/select/text)
│   │   └── ui/              # Button, Modal, AutoTextarea, Toaster, etc.
│   ├── context/AppContext.tsx  # Workspace state + localStorage persistence
│   ├── data/                # Domain definitions and sample projects
│   ├── lib/                 # Conversation engine, mock AI, requirements, brief, PDF
│   ├── pages/               # Landing, Analyst, Dashboard, Requirements, Brief, History
│   ├── App.tsx              # Routes
│   ├── index.css            # Tailwind layers and base styles
│   └── main.tsx             # Entry point
├── index.html
├── tailwind.config.js
├── vite.config.ts
└── tsconfig*.json
```

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing page |
| `/analyst` | Start a new idea or continue `/analyst?project=<id>` |
| `/dashboard` | Workspace overview |
| `/history` | All projects with search, filters, edit and delete |
| `/projects/:id/requirements` | Requirements workspace (unlocks after the 12 questions) |
| `/projects/:id/brief` | Editable brief and PDF export (unlocks after requirements) |

Legacy `/projects/:id/questions` links redirect into the AI Analyst chat.

## How it works

1. Describe your idea on the AI Analyst page.
2. The analyst frames the problem, audience, wedge, and watch-outs, then asks the 12 questions inside the chat.
3. Each submitted answer becomes a user message in the transcript, a confirmed requirement, and part of the progress score (sets complete at 35% → 50% → 70%).
4. After the final question the analyst posts a confirmation summarizing every recorded answer and listing any skipped optional questions as open decisions.
5. Review requirements, generate the brief, edit it inline, and download the PDF.

Answers are stored in `project.answers`; older saved workspaces are migrated automatically the next time the app loads (`ensureTranscript` in `src/lib/conversation.ts`).

## Data & privacy

All project data stays in this browser:

- `hackbrief.workspace.v1` — projects, messages, answers, requirements, briefs, and activity
- `hackbrief.theme.v1` — `"dark"` or `"light"`

Clearing site data or using a different browser starts a fresh workspace with the sample projects.
