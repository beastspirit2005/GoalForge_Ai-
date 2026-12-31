# GoalForge AI — Frontend

[![GitHub](https://img.shields.io/badge/GitHub-beastspirit2005%2FGoalForge__Ai---181717?logo=github)](https://github.com/beastspirit2005/GoalForge_Ai-)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)

Web frontend for **GoalForge AI** — an AI-powered OKR, goal alignment, and workforce performance intelligence platform featuring role-based workspaces (Super Admin, Admin, Manager, Employee) and a dual-engine AI coach (Google Gemini cloud + private local Ollama).

> **Note:** This image is designed to run alongside [`1065925/goalforge-backend`](https://hub.docker.com/r/1065925/goalforge-backend), PostgreSQL 16, and (optionally) Redis and Ollama.

---

## Quick Start (Full Stack)

Clone the repository and launch the complete stack with Docker Compose:

```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
docker compose up -d
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000`
- **API Docs:** `http://localhost:8000/docs`

---

## Run Standalone

```bash
docker run -d \
  --name goalforge-frontend \
  -p 3000:3000 \
  -e API_PROXY_TARGET=http://host.docker.internal:8000 \
  1065925/goalforge-frontend:latest
```

---

## Configuration

| Variable | Type | Default | Description |
| --- | --- | --- | --- |
| `API_PROXY_TARGET` | Build ARG & Runtime ENV | `http://backend:8000` | Internal backend URL used for Next.js SSR fetches and `/api/*` rewrites (rewrites are baked in at build time). |
| `NEXT_PUBLIC_API_URL` | Optional Build ARG | *(empty — uses `/api`)* | Explicit public backend base URL if not proxying through `/api`. |

---

## Features

- Role-based dashboards for **Employees**, **Managers**, **Admins**, and **Super Admins**
- Goal & milestone lifecycle with approval queues and progress cascades
- Hybrid AI Buddy supporting **Google Gemini** (including BYOK) and direct browser-to-**Ollama** local inference
- Workload heatmaps, capacity planning, skill profiles, gamification, and audit views
- Light and dark mode support

---

## Source & Support

- **Source code:** https://github.com/beastspirit2005/GoalForge_Ai-
- **Backend image:** https://hub.docker.com/r/1065925/goalforge-backend
