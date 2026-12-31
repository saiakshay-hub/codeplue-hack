# HackBrief AI — AI Hackathon Brief Generator

A frontend template for turning a rough hackathon idea into a structured, submission-ready project brief.

The AI Analyst submits project ideas to the Django Agent API. Django retrieves reference material from Chroma, runs DeepSeek analysis, and returns conditional follow-up questions or a final analysis. Answers, requirements, and project briefs are still managed by the existing frontend workspace.

## Features

- **Django AI Analyst** — idea → RAG-backed analysis → conditional in-chat questions → final analysis.
- **Editable conversation** — edit your idea, edit follow-up messages, or edit any submitted answer in place and watch the requirements and confirmation refresh.
- **Regenerate, copy, and follow-up** — every AI response can be regenerated with varied wording, copied to the clipboard, or challenged with a follow-up at any time.
- **Requirements workspace** — auto-derived requirements, manual edits, and open decisions that update as answers change.
- **Editable project brief** — inline-editable brief sections with live preview and progress tracking.
- **PDF export** — multi-page, submission-ready PDF with page numbers and footers (generated in the browser with jsPDF).
- **Project history & dashboard** — all projects, activity feed, search/filter, rename, delete, and restore sample projects.
- **Local-first workspace** — projects, answers, and final analysis are saved to the browser's `localStorage`; AI requests run through Django.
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

New projects use the Django API for all AI responses. Existing sample projects retain their local demonstration responses.

## Getting started

Start the backend from the repository root in one PowerShell terminal:

```powershell
python -m pip install -r requirements.txt
$env:DEEPSEEK_API_KEY = "your-provider-key"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
python manage.py runserver 127.0.0.1:8000
```

Set `DB_PASSWORD` (and, if needed, `DB_HOST`/`DB_PORT`) in that terminal for the existing MySQL configuration. `DEEPSEEK_BASE_URL` and `DEEPSEEK_MODEL` are optional; they default to the configured NumES-compatible endpoint and DeepSeek model.

Start the frontend in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend calls `http://127.0.0.1:8000/api/agent/` by default. Override the Django origin with the frontend-only `VITE_API_BASE_URL` environment variable if necessary. Never put the provider key in a `VITE_*` variable or frontend `.env` file.

Useful frontend commands:

```powershell
npm run build
npm run preview
```

Requires Node.js 18+ and Python 3.12+.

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
2. The frontend submits the idea to Django. The backend retrieves relevant corpus chunks and asks DeepSeek whether more information is needed.
3. If needed, Django returns follow-up questions; answers are submitted back to Django with the earlier answers and questions.
4. Django returns a final analysis, which is shown in the Analyst conversation and on the project card in the dashboard.
5. Review the captured requirements, generate the brief, edit it inline, and download the PDF.

Answers are stored in `project.answers`; older saved workspaces are migrated automatically the next time the app loads (`ensureTranscript` in `src/lib/conversation.ts`).

## Data & privacy

Workspace data is saved in this browser. Project ideas and answers are sent to the configured Django service for analysis:

- `hackbrief.workspace.v1` — projects, messages, answers, requirements, briefs, and activity
- `hackbrief.theme.v1` — `"dark"` or `"light"`

The AI provider key is read only by Django from `DEEPSEEK_API_KEY`; it is never sent to or bundled with React. Configure production Django hosts, CORS origins, database credentials, and `DJANGO_SECRET_KEY` using server-side environment variables.

Clearing site data or using a different browser starts a fresh workspace with the sample projects.
