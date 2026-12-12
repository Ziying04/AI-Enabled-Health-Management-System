# Health Assistant System

This project is a comprehensive health assistant system utilizing a modern microservice architecture, completely dockerized for easy deployment and testing.

## Prerequisites
Before running the system on a new machine, ensure you have the following installed:
- [Git](https://git-scm.com/downloads) (for downloading the source code)
- [Docker & Docker Compose](https://docs.docker.com/get-docker/) (for running the backend microservices and database)
- [Node.js (v18+)](https://nodejs.org/) (for running the frontend application)

---

## 1. Downloading the Source Code

To get started, clone the repository to your local machine:

```bash
git clone https://github.com/Ziying04/Personal-Health-Assistant.git
cd Health-Assistant
```

*(If you received this project as a ZIP file, simply extract the ZIP and open a terminal inside the extracted `Health-Assistant` directory.)*

---

## 2. Environment Setup

The project relies on environment variables (`.env` files) to configure the database and service connections. 

For the final submission, the necessary `.env` files are already included in the project directory (e.g., in the root directory and under each service in `./services/`). 

If you are setting this up from scratch and they are missing, make sure you create a `.env` file in the root directory with the following database credentials:
```env
POSTGRES_USER=healthuser
POSTGRES_PASSWORD=healthpass
POSTGRES_DB=healthdb
POSTGRES_HOST=health-postgres
POSTGRES_PORT=5432
```
And ensure each service under `./services/` has its respective `.env` file configured.

---

## 3. Running the Backend Services (Docker Deploy)

The backend consists of multiple microservices (Health Record, Auth, AI Agent, Habit Tracker, Wearable, User Profile) and a PostgreSQL database. They are all orchestrated using Docker Compose.

1. Open a terminal in the root directory of the project.
2. Build and start all services in detached mode:
   ```bash
   docker-compose up -d --build
   ```
3. **Important: Initializing the AI Model**
   On the very first boot, you must pull the AI model into the Ollama service container so the AI Agent can function properly. Run the following command:
   ```bash
   docker exec -it ollama_service ollama pull llama3
   ```
   *(Note: This might take a few minutes depending on your internet connection as it downloads the model).*

---

## 4. Database Seeding (Mock Data for Testing)

If you are grading or testing this project and want to immediately see how the dashboard looks with populated data (health records, habits, and user profile), you can run the automated seed script. 

1. Ensure the backend Docker containers are fully up and running.
2. Open a terminal in the root directory.
3. Run the Python seed script (requires the `requests` library: `pip install requests`):
   ```bash
   python seed.py
   ```
4. Wait for it to complete. You can now log into the frontend using the mock credentials provided by the script (`test@example.com` / `Password123!`).

---

## 5. Running the Frontend

The frontend is built with React and Vite. It is run locally using Node.js.

1. Open a **new** terminal window.
2. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
3. Install the dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open your browser and navigate to the URL provided in the terminal (usually `http://localhost:5173`) to interact with the system.

---

## Hardware Acceleration for AI (Optional)

Running Large Language Models (LLMs) on a CPU via Docker can be slow. If you have a dedicated GPU and Ollama installed natively on your host machine, you can route the AI traffic to your host machine for maximum performance.

To enable GPU-accelerated mode:
1. Open `./services/ai-agent-service/.env` in a text editor.
2. Set the base URL to point to your host machine:
   ```env
   OLLAMA_BASE_URL=http://host.docker.internal:11434
   ```
3. Restart the AI Agent container:
   ```bash
   docker-compose restart ai-agent-service
   ```
