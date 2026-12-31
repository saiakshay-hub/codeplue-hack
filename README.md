# HackBrief AI

A Django + React/Vite full-stack application that turns vague hackathon ideas into submission-ready project briefs. Features a RAG pipeline (Chroma + sentence-transformers embeddings) and DeepSeek AI agent for project analysis.

## Architecture

- **Backend:** Django 6.0 + MySQL/SQLite + Chroma vector DB + LangChain RAG + OpenAI client (DeepSeek)
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion
- **AI:** DeepSeek API via OpenAI-compatible client
- **Embeddings:** sentence-transformers/all-MiniLM-L6-v2

## Project Structure

```
codeplue-hack/
├── ai_analytics/          # Django project settings
├── backend/               # Django app (RAG pipeline, agent API)
│   ├── views.py           # Agent view, RagPipeline with Chroma indexing
│   ├── tests.py           # Backend API tests
│   └── urls.py            # URL routing
├── frontend/              # React/Vite frontend
│   ├── src/
│   │   ├── context/       # App state (AppContext)
│   │   ├── lib/           # agentApi, mockAI, conversation, requirements, brief, pdf, utils
│   │   ├── pages/         # Landing, Dashboard, Analyst, Requirements, Brief, History
│   │   └── components/    # UI components
│   └── package.json
├── corpus_data/           # PDF corpus for RAG
├── chroma_db/             # Vector database (generated at runtime)
├── requirements.txt       # Python dependencies
├── .env.example           # Environment variable template
└── manage.py
```

## Quick Start

### 1. Clone

```bash
git clone https://github.com/saiakshay-hub/codeplue-hack.git
cd codeplue-hack
```

### 2. Configure Environment

Copy the example and fill in your values:

```bash
copy .env.example .env   # Windows
cp .env.example .env     # Mac/Linux
```

Edit `.env` with your settings:

```env
DB_ENGINE=django.db.backends.mysql
DB_NAME=ai_analyst
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_HOST=127.0.0.1
DB_PORT=3306

DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.numes.ai/api/v1
DEEPSEEK_MODEL=deepseek/deepseek-v4.1-flash:free

DJANGO_SECRET_KEY=your-secret-key
DJANGO_DEBUG=True
```

### 3. Backend Setup

```bash
# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate   # Windows
source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Start server
python manage.py runserver
```

Backend runs on **http://localhost:8000**

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173** (or next available port)

### 5. Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DEEPSEEK_API_KEY` | Yes | — | DeepSeek API key for AI analysis |
| `DB_PASSWORD` | Yes* | — | MySQL password (*if using MySQL) |
| `DB_ENGINE` | No | `django.db.backends.mysql` | `mysql` or `django.db.backends.sqlite3` |
| `DB_NAME` | No | `ai_analyst` | Database name |
| `DB_USER` | No | `root` | MySQL username |
| `DB_HOST` | No | `127.0.0.1` | MySQL host |
| `DB_PORT` | No | `3306` | MySQL port |
| `DJANGO_SECRET_KEY` | No | — | Django secret key |

## API Endpoint

```
POST /api/agent/
Content-Type: application/json

{
  "project_info": "A clinic coordination app for small community clinics.",
  "answers": {},
  "previous_questions": [],
  "follow_up": ""
}
```

Response:
```json
{
  "status": "needs_information",
  "message": "I need a few more details...",
  "questions": ["Who is the primary user?"],
  "analysis": null
}
```

## Testing

```bash
# Backend tests
python manage.py test backend

# Frontend build check
cd frontend
npm run build
```

## .gitignore

Excludes: `__pycache__/`, `*.pyc`, `db.sqlite3`, `.env`, `venv/`, `env/`, `chroma_db/`

## License

MIT