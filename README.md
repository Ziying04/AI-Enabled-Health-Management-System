# AI-Enabled Health Management System

A privacy-first personal health assistant built on a **microservice architecture** and powered by a **locally hosted LLM (Ollama + Llama 3)**. Users can upload medical records, track habits, medications and symptoms, sync wearable data, and chat with an AI assistant that understands their health context. **No health data is sent to a third-party AI provider.** All AI inference runs on your own machine.

---

## ✨ Key Features

- **🔒 Local LLM (Ollama)**: AI analysis and chat run on a self-hosted Llama 3 model through Ollama, so sensitive medical data stays on your infrastructure. You can run it in Docker (CPU) or natively on the host (GPU).
- **📄 Health Record Analysis**: Upload PDFs or images. OCR (Tesseract and pdfplumber) extracts the text, ChromaDB stores it as embeddings, and the LLM produces summaries and insights (RAG).
- **💬 AI Health Chat**: A context-aware assistant that combines your records, profile, habits and medications to answer questions.
- **✅ Habit, Medication & Symptom Tracker**: Daily logging, reminders, adherence tracking and AI-generated smart suggestions.
- **⌚ Wearable Integration**: Fitbit OAuth sync for steps and activity data.
- **📊 Dashboard**: Vitals, AI insights, adherence and recent activity in one view.
- **🔐 JWT Authentication**: Stateless auth shared across all services.

---

## 🏗️ Architecture

```
                ┌──────────────────────────┐
                │  React + Vite Frontend   │  :5173
                └────────────┬─────────────┘
                             │ REST (JWT)
 ┌──────────┬───────────┬────┴──────┬────────────┬────────────┐
 │  Auth    │  Health   │ AI Agent  │  Habit     │ Wearable   │ User Profile
 │  :8001   │  Record   │  :8002    │  Tracker   │  :8003     │  :8004
 │          │  :8000    │           │  :8005     │            │
 └────┬─────┴─────┬─────┴─────┬─────┴─────┬──────┴─────┬──────┘
      │           │           │           │            │
      └───────────┴─────┬─────┴───────────┴────────────┘
                        │                 │
              ┌─────────┴───────┐   ┌─────┴────────────────┐
              │  PostgreSQL 15  │   │ Ollama (Llama 3)     │
              │  (db per svc)   │   │ + ChromaDB vectors   │
              └─────────────────┘   └──────────────────────┘
```

| Service | Port | Responsibility |
|---|---|---|
| `health-record-service` | 8000 | Upload and manage medical records |
| `auth-service` | 8001 | Registration, login, JWT issuing |
| `ai-agent-service` | 8002 | OCR, RAG (ChromaDB), Ollama LLM, chat |
| `wearable-service` | 8003 | Fitbit OAuth and data sync |
| `user-profile-service` | 8004 | User profile and AI health summaries |
| `habit-tracker-service` | 8005 | Habits, medications, symptoms, reminders |
| `health-postgres` | 5433 (host) | PostgreSQL. One database per service (see `init.sql`) |
| `ollama` | 11435 (host) | Local LLM server |

**Tech stack:** FastAPI · SQLAlchemy · Alembic · PostgreSQL · Ollama (Llama 3) · ChromaDB · Tesseract OCR · React 19 · Vite · Tailwind CSS · Docker Compose

---

## 📋 Prerequisites

- [Git](https://git-scm.com/downloads)
- [Docker & Docker Compose](https://docs.docker.com/get-docker/)
- [Node.js v18+](https://nodejs.org/)
- *(Optional)* [Ollama](https://ollama.com/download) installed natively, if you want GPU acceleration
- Roughly **8 GB of free RAM** and **5 GB of disk space** for the Llama 3 model

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Ziying04/AI-Enabled-Health-Management-System.git
cd AI-Enabled-Health-Management-System
```

### 2. Configure environment variables

Real `.env` files are **not committed** because they contain secrets. Each service ships a `.env.example` template instead. Copy every template to `.env`:

```bash
cp .env.example .env
for svc in services/*/; do cp "$svc/.env.example" "$svc/.env"; done
```

Next, edit the new `.env` files:

1. Set a strong `POSTGRES_PASSWORD` in the root `.env`. Use the **same password** in every service's `DATABASE_URL` / `CHAT_DB_URL`.
2. Generate one JWT secret and paste the **same** `SECRET_KEY` into **every** service `.env`:
   ```bash
   python -c "import secrets; print(secrets.token_hex(32))"
   ```
3. *(Optional)* Add your Fitbit credentials to `services/wearable-service/.env`.

### 3. Start the backend

```bash
docker compose up -d --build
```

### 4. Pull the local LLM (first run only)

```bash
docker exec -it ollama_service ollama pull llama3
```

The model is stored in the `ollama_data` volume, so you only download it once.

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

---

## 🧠 Local LLM Configuration (Ollama)

The AI Agent reaches Ollama through `OLLAMA_BASE_URL` in `services/ai-agent-service/.env`.

| Mode | `OLLAMA_BASE_URL` | Notes |
|---|---|---|
| **Docker (default)** | `http://ollama:11434` | Works out of the box. Runs on CPU, so it is slower. |
| **Native host (GPU)** | `http://host.docker.internal:11434` | Install Ollama on the host and run `ollama pull llama3`. Much faster on a GPU. |

After changing the value, restart the agent:

```bash
docker compose restart ai-agent-service
```

> **Linux users:** `host.docker.internal` is not defined by default. Add this to `ai-agent-service` in `docker-compose.yml`:
> ```yaml
> extra_hosts:
>   - "host.docker.internal:host-gateway"
> ```
> Also start Ollama with `OLLAMA_HOST=0.0.0.0` so containers can reach it.

The model is currently `llama3` (the default in `app/agent.py` and `app/agent_job/handle_llm.py`). To try another model, such as `llama3.1` or `mistral`, pull it and update that default.

---

## 🔐 Security Notes

- Never commit `.env` files. `.gitignore` already excludes them.
- Use unique, strong values for `POSTGRES_PASSWORD` and `SECRET_KEY`.
- This project is for educational purposes and is **not a certified medical device**. AI output is not medical advice.

---

## 📁 Project Structure

```
├── docker-compose.yml
├── init.sql              # creates one database per service
├── .env.example          # root env template (PostgreSQL)
├── frontend/             # React + Vite client
└── services/
    ├── ai-agent-service/       # Ollama LLM, OCR, ChromaDB RAG, chat
    ├── auth-service/
    ├── habit-tracker-service/
    ├── health-record-service/
    ├── user-profile-service/
    └── wearable-service/
```
