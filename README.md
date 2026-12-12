# 🩺 AI-Enabled Health Management System

> A privacy-first personal health assistant that turns scattered medical records, daily habits and wearable data into personalised, AI-generated health insights, **powered entirely by a local LLM (Ollama + Llama 3) running on your own machine.**

![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Llama_3-black)
![ChromaDB](https://img.shields.io/badge/ChromaDB-RAG-orange)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

---

## 📖 Table of Contents

1. [About the Project](#-about-the-project)
2. [Why a Local LLM?](#-why-a-local-llm)
3. [Features](#-features)
4. [How the AI Works](#-how-the-ai-works)
5. [System Architecture](#️-system-architecture)
6. [Tech Stack](#-tech-stack)
7. [Getting Started](#-getting-started)
8. [Local LLM Configuration](#-local-llm-configuration-ollama)
9. [API Overview](#-api-overview)
10. [Project Structure](#-project-structure)
11. [Limitations & Future Work](#-limitations--future-work)
12. [Disclaimer](#️-disclaimer)

---

## 💡 About the Project

Most people's health information is **fragmented**: lab reports sit in PDFs and phone photos, medications live in their memory, step counts sit in a fitness app, and symptoms go unrecorded. When people want to understand their health, they have to piece everything together themselves, or paste private medical documents into a public AI chatbot.

The **AI-Enabled Health Management System** brings all of this into one place:

- 📄 **Upload** medical records (PDFs or photos). The system reads them with OCR and understands them with an LLM.
- ✅ **Track** daily habits, medications and symptoms.
- ⌚ **Sync** activity data from a Fitbit wearable.
- 💬 **Ask** an AI assistant questions such as *"Is my cholesterol getting better?"* or *"What should I change in my routine?"*. The answers are grounded in **your own** records and logs, not generic internet advice.

Everything is built as **independent microservices** and orchestrated with Docker Compose. The AI runs on a **self-hosted language model**, so personal health data never leaves the machine.

---

## 🔒 Why a Local LLM?

Health data is among the most sensitive personal data there is. Sending it to a cloud AI API raises privacy, compliance and cost concerns. This project therefore uses **[Ollama](https://ollama.com/)** to run **Meta's Llama 3** model locally:

| | Cloud AI API | **This project (Ollama)** |
|---|---|---|
| Medical data leaves your machine | ✅ Yes | ❌ **No** |
| Requires API key / paid usage | ✅ Yes | ❌ **No, free** |
| Works offline (after model download) | ❌ No | ✅ **Yes** |
| Model can be swapped | Limited | ✅ **Any Ollama model** |

Ollama can run **inside Docker** (simple setup, CPU-only) or **natively on the host** (uses your GPU for much faster responses). See [Local LLM Configuration](#-local-llm-configuration-ollama).

---

## ✨ Features

### 📄 Health Records
- Upload medical documents as **PDF or image** (lab reports, prescriptions, discharge summaries).
- Text is extracted automatically using **Tesseract OCR** and **pdfplumber**.
- The LLM generates a **plain-language summary** of each record.
- Pure image records with no readable text (e.g. X-rays, ultrasounds) are detected and flagged instead of producing nonsense output.
- Records can be viewed, edited, re-processed and deleted. Deleting a record also removes its AI embeddings.

### 💬 AI Health Chat
- A conversational assistant that answers questions using **your** health context.
- Understands follow-up questions (e.g. *"what about **it**?"*) by rewriting them with the help of the chat history.
- Can focus on **specific selected records** or on your whole health profile.
- A **recommendation mode** returns structured, actionable suggestions.
- Chat history is saved and condensed into a **long-term memory summary**, so the assistant remembers past conversations.

### ✅ Habit, Medication & Symptom Tracker
- Create custom **habits** (water intake, sleep, exercise, etc.) and log them on a calendar.
- Manage **medications** with schedules, mark doses as taken, and see **adherence** statistics.
- Log **symptoms** with severity to spot patterns over time.
- **Reminders** for upcoming habits and medications.
- **AI Smart Suggestions**: the LLM recommends new habits based on your health records and current routine.
- Analytics charts for habits, medications and wearable activity.

### ⌚ Wearable Integration
- Connect a **Fitbit** account via OAuth 2.0.
- Sync daily steps and activity data, which also feed into the AI's lifestyle analysis.

### 📊 Personal Dashboard
- One overview of your vitals, AI health insights, medication adherence, habit progress, recent logs, symptoms, wearable stats and notifications.

### 👤 User Profile & Authentication
- Secure registration and login with **JWT** tokens and bcrypt-hashed passwords.
- A profile with demographics and health goals (age, gender, height, weight). The AI uses it to personalise answers.

---

## 🧠 How the AI Works

The `ai-agent-service` is the brain of the system. It runs several AI pipelines, all powered by the local Ollama model.

### 1. Medical Record Processing (RAG Ingestion)

```mermaid
flowchart LR
    A[User uploads PDF/Image] --> B[OCR: Tesseract / pdfplumber]
    B --> C{Readable text?}
    C -- No --> D[Flag as pure imaging record]
    C -- Yes --> E[Split into chunks]
    E --> F[LLM tags each chunk<br/>e.g. Lab Result, Medication, Diagnosis]
    F --> G[(ChromaDB vector store)]
    F --> H[LLM generates record summary]
    G --> I[Mark clinical profile as outdated]
```

- Processing runs as a **background task**, so the UI never freezes while the LLM works.
- A **concurrency limit (semaphore)** keeps the number of simultaneous requests to Ollama small, so a large document doesn't crash the model server.
- Each user's embeddings are isolated by `user_id`.

### 2. Memory Compression
Instead of re-reading every record for each question, the system keeps a **rolling master summary** of the user's clinical history. When new records arrive, a *dirty flag* is set in the profile service. The next time the user opens the app, the AI merges only the **new** information into the existing summary, like a snowball growing. This keeps responses fast and prompts short.

### 3. Weekly Lifestyle Insights
Habit logs, medication adherence, symptom logs and wearable data are combined into a **weekly tracker summary**. The LLM uses it to explain lifestyle trends (e.g. *"Your sleep has dropped on days you skipped exercise"*).

### 4. Smart Chat with Context Routing

```mermaid
flowchart LR
    Q[User question] --> R[Pass 1: LLM router]
    R -->|rewrites follow-ups and<br/>picks needed categories| S{Context builder}
    S --> C1[Clinical: ChromaDB + summary]
    S --> C2[Lifestyle: habits, symptoms, wearable]
    S --> C3[Medications]
    S --> C4[Demographics]
    S --> C5[Long-term chat memory]
    C1 & C2 & C3 & C4 & C5 --> P[Pass 2: Final prompt to Llama 3]
    P --> A[Personalised answer]
```

Rather than stuffing every piece of data into the prompt, a first, lightweight LLM call **decides which data categories are relevant** (clinical, lifestyle, medications, demographics or chat memory). Only those are fetched, which gives **more accurate answers, shorter prompts and faster responses** on local hardware.

### 5. Reliability Safeguards
- **In-flight locks** stop duplicate LLM jobs when the frontend polls repeatedly.
- **Per-user chat locks** prevent overlapping requests (HTTP 429 while a reply is being generated).
- **Defensive JSON parsing** and fallbacks handle imperfect LLM output.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    FE["React + Vite Frontend :5173"]

    subgraph Microservices [FastAPI Microservices]
        AUTH["Auth :8001"]
        REC["Health Record :8000"]
        AI["AI Agent :8002"]
        HAB["Habit Tracker :8005"]
        WEAR["Wearable :8003"]
        PROF["User Profile :8004"]
    end

    FE --> AUTH & REC & AI & HAB & WEAR & PROF
    REC -->|trigger processing| AI
    AI -->|fetch context| PROF & HAB & WEAR & REC

    PG[("PostgreSQL 15<br/>one DB per service")]
    OL["Ollama · Llama 3"]
    CH[("ChromaDB<br/>vector store")]
    FIT["Fitbit API"]

    AUTH & REC & AI & HAB & WEAR & PROF --> PG
    AI --> OL
    AI --> CH
    WEAR --> FIT
```

| Service | Port | Database | Responsibility |
|---|---|---|---|
| `health-record-service` | 8000 | `record_db` | Upload, store and manage medical record files |
| `auth-service` | 8001 | `auth_db` | Registration, login, JWT issuing |
| `ai-agent-service` | 8002 | `chat_db` | OCR, RAG with ChromaDB, Ollama LLM pipelines, chat |
| `wearable-service` | 8003 | `wearable_db` | Fitbit OAuth and activity sync |
| `user-profile-service` | 8004 | `profile_db` | Profile, AI clinical and lifestyle summaries |
| `habit-tracker-service` | 8005 | `habit_db` | Habits, medications, symptoms, reminders |
| `health-postgres` | 5433 (host) | – | PostgreSQL server |
| `ollama` | 11435 (host) | – | Local LLM server |

**Design principles**
- **Database-per-service**: each microservice owns its data, and services talk only through REST APIs.
- **Stateless JWT auth**: the auth service issues the token, and every other service verifies it with a shared secret.
- **Asynchronous AI**: heavy LLM work runs in background tasks, so the API stays responsive.

---

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, Radix UI, Axios, date-fns, Lucide icons |
| **Backend** | Python, FastAPI, SQLAlchemy, Alembic, Pydantic, uv |
| **AI / ML** | Ollama, Llama 3, ChromaDB (vector search / RAG), LangChain, Tesseract OCR, pdfplumber |
| **Data** | PostgreSQL 15 |
| **Auth** | JWT (python-jose), bcrypt / passlib |
| **Integrations** | Fitbit Web API (OAuth 2.0) |
| **DevOps** | Docker, Docker Compose |

---

## 🚀 Getting Started

### Prerequisites
- [Git](https://git-scm.com/downloads)
- [Docker & Docker Compose](https://docs.docker.com/get-docker/)
- [Node.js v18+](https://nodejs.org/)
- About **8 GB of free RAM** and **5 GB of disk space** for the Llama 3 model
- *(Optional)* [Ollama](https://ollama.com/download) installed natively, for GPU acceleration

### 1. Clone the repository
```bash
git clone https://github.com/Ziying04/AI-Enabled-Health-Management-System.git
cd AI-Enabled-Health-Management-System
```

### 2. Configure environment variables
Real `.env` files are **not committed** because they contain secrets. Each service ships a `.env.example` template. Copy them:

```bash
cp .env.example .env
for svc in services/*/; do cp "$svc/.env.example" "$svc/.env"; done
```

Then edit the new `.env` files:
1. Set a strong `POSTGRES_PASSWORD` in the root `.env`. Use the **same password** in every service's `DATABASE_URL` / `CHAT_DB_URL`.
2. Generate **one** JWT secret and paste the **same** `SECRET_KEY` into **every** service `.env`:
   ```bash
   python -c "import secrets; print(secrets.token_hex(32))"
   ```
3. *(Optional)* Add Fitbit credentials to `services/wearable-service/.env`.

### 3. Start the backend
```bash
docker compose up -d --build
```

### 4. Download the local LLM (first run only)
```bash
docker exec -it ollama_service ollama pull llama3
```
The model is stored in the `ollama_data` volume, so it is downloaded only once.

### 5. Start the frontend
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**, register an account, complete your profile, and upload your first record.

> 💡 Interactive API docs (Swagger) are available for each service at `http://localhost:<port>/docs`, e.g. http://localhost:8002/docs.

---

## 🧠 Local LLM Configuration (Ollama)

The AI Agent reaches Ollama through `OLLAMA_BASE_URL` in `services/ai-agent-service/.env`:

| Mode | `OLLAMA_BASE_URL` | When to use |
|---|---|---|
| **Docker (default)** | `http://ollama:11434` | Easiest setup. Runs on CPU, so it is slower. |
| **Native host (GPU)** | `http://host.docker.internal:11434` | You have a GPU. Install Ollama on the host and run `ollama pull llama3`. |

After changing the value:
```bash
docker compose restart ai-agent-service
```

> **Linux users:** `host.docker.internal` is not defined by default. Add this to the `ai-agent-service` block in `docker-compose.yml`:
> ```yaml
> extra_hosts:
>   - "host.docker.internal:host-gateway"
> ```
> Also start the host Ollama with `OLLAMA_HOST=0.0.0.0` so containers can reach it.

**Changing the model:** the default is `llama3` (set in `app/agent.py` and `app/agent_job/handle_llm.py`). To try another model, such as `llama3.1`, `mistral` or `gemma2`, pull it with `ollama pull <model>` and update that default.

---

## 🔌 API Overview

| Service | Key endpoints |
|---|---|
| **Auth** `/auth` | `POST /register`, `POST /login`, `GET /users/me` |
| **Health Records** `/records` | `POST /upload`, `GET /`, `GET /{id}`, `GET /file/{id}`, `PATCH /edit/{id}`, `DELETE /{id}` |
| **AI Agent** `/AIProcess` | `POST /process/{record_id}`, `POST /ask`, `GET /chat/history`, `GET /sync-context`, `GET /habits/smart-suggestions` |
| **Habit Tracker** `/habits`, `/medications`, `/reminders` | Habit templates & logs, symptoms, medications & dose logs, reminders |
| **User Profile** `/profile` | `GET /`, `PATCH /edit` |
| **Wearable** `/wearable` | `GET /auth/fitbit/login`, `POST /fitbit/sync`, `GET /fitbit/summary`, `GET /fitbit/steps` |

Full request and response schemas are listed in each service's `/docs` page.

---

## 📁 Project Structure

```
AI-Enabled-Health-Management-System/
├── docker-compose.yml          # orchestrates all services, PostgreSQL & Ollama
├── init.sql                    # creates one database per service
├── .env.example                # root env template (PostgreSQL)
├── frontend/                   # React + Vite client
│   └── src/
│       ├── pages/              # Dashboard, Records, AIChat, HabitTracker, Profile...
│       ├── features/           # feature modules (components + hooks)
│       └── api/                # Axios API clients per service
└── services/
    ├── ai-agent-service/       # Ollama LLM, OCR, ChromaDB RAG, chat engine
    │   └── app/agent_job/      # record processing, chat routing, tracker insights
    ├── auth-service/
    ├── habit-tracker-service/
    ├── health-record-service/
    ├── user-profile-service/
    └── wearable-service/
```

Each service follows the same layout: `app/` (FastAPI app, models, schemas, routes), `alembic/` (DB migrations), `Dockerfile`, `pyproject.toml`, and `.env.example`.

---

## 🧭 Limitations & Future Work

- **CPU inference is slow.** Running Ollama natively with a GPU is strongly recommended.
- OCR quality depends on scan quality. Handwritten documents are not reliably supported.
- Only Fitbit is supported among wearables. Apple Health and Google Fit are planned.
- Frontend service URLs are currently hard-coded to `localhost`. An API gateway or environment-based config is planned.
- Possible future additions: multi-language support, doctor sharing and export, push notifications, and fine-tuned medical models.

---

## 🔐 Security Notes

- Never commit `.env` files. They are excluded by `.gitignore`.
- Use unique, strong values for `POSTGRES_PASSWORD` and `SECRET_KEY`.
- All AI processing happens locally. No data is sent to external AI providers.

---

## ⚠️ Disclaimer

This project was built for **educational and research purposes**. It is **not a certified medical device**, and the AI-generated output is **not medical advice**. Always consult a qualified healthcare professional about medical decisions.