<p align="center">
  <img src="https://raw.githubusercontent.com/beastspirit2005/GoalForge_Ai-/main/frontend/public/logo-full.png" width="220" alt="GoalForge AI — People · Plans · Progress" />
</p>

<h1 align="center">GoalForge AI</h1>

<p align="center">
  <strong>AI-Powered OKRs, Alignment Cascades &amp;<br>Workforce Performance Intelligence — v3.1</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-3.1-4F46E5?style=for-the-badge" alt="Version 3.1" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000" alt="React 19" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Ollama-Local%20AI-orange?style=for-the-badge&logo=ollama" alt="Ollama" />
  <img src="https://img.shields.io/docker/pulls/1065925/goalforge-frontend?style=for-the-badge&logo=docker&label=Frontend%20Pulls" alt="Docker Hub Frontend Pulls" />
  <img src="https://img.shields.io/docker/pulls/1065925/goalforge-backend?style=for-the-badge&logo=docker&label=Backend%20Pulls" alt="Docker Hub Backend Pulls" />
</p>

---

## Overview

GoalForge AI is an open-source OKR (Objectives and Key Results) and workforce performance intelligence platform. Teams align corporate objectives to department targets, tasks, and individual goals while proactively detecting burnout and delivery risks.

Its **Dual-Engine Hybrid AI System** lets you run **Google Gemini** (cloud or personal BYOK) for fast reasoning, or route directly to **local Ollama** for zero-egress privacy.

---

## What's New in v3.0 / v3.1

### Complete Core APIs & Live Workspace Experience (v3.0)
*   **DB-Backed Notifications API + Live Bell:** Owner-scoped `GET /notifications`, `PATCH /notifications/{id}/read` (IDOR-protected), and `POST /notifications/read-all` wired directly to the navbar bell with 60s serverless-safe polling.
*   **Quarterly Goal Cycles CRUD:** Full `/cycles` lifecycle API (`create`, `update`, `activate`, `close`, `/active`) enforcing a single active cycle with live goal-count and completion rollups inside `/admin/cycles` and the navbar cycle pill.
*   **Role-Scoped Global `⌘K` Search:** `GET /search?q=...` inside the command palette searching `goals`, `tasks`, `targets`, `strategic_objectives`, and `users` while strictly enforcing RBAC visibility.

### Visual Alignment & Dependency Intelligence (v3.1)
*   **Strategic Objectives & Alignment Tree (`/admin/objectives`):** Interactive collapsible **Objective → Target → Task → Goal** rollup tree with live progress bars, KPI strip, create/delete modals, and target linking.
*   **Task Dependency DAG & Slip-Impact Simulator (`/manager/dependencies`):** Blocked-task alerts, cycle-safe dependency link management (backend DFS cycle prevention), and click-to-simulate downstream slip impact (`+Nd` estimated delay).

### Public Pages, Contact Forwarding & SEO
*   Custom `404`, `error`, and `global-error` boundaries, plus `/about`, `/support` (searchable FAQ accordion), `/security`, `/privacy`, `/terms`, `robots.txt`, and `sitemap.xml`.
*   Working **`/contact` form** backed by `POST /contact` forwarding inquiries via SMTP to `CONTACT_EMAIL` with `Reply-To`, HTML escaping, CRLF injection stripping, hidden honeypot spam trap, and `5 req / 15 min / IP` rate limiting.

### UI, Branded Loading & Motion System
*   Collapsible `w-60 ↔ w-16` sidebar with accordion sections for `super_admin` and dynamic route breadcrumbs.
*   Neutral light/dark surface system (`Geist` + `Geist Mono` + `Outfit` wordmark via `next/font/google`), `motion` primitives with global `<MotionConfig reducedMotion="user">`, custom animated `BrandLoader`, route-matched `loading.tsx` skeletons, `AiThinkingState` staged progress, and `2px` top `RouteProgressBar`.

### Docker Optimization & Security Hardening
*   **Multi-stage slim Docker images:**
    *   `1065925/goalforge-frontend`: **2.2 GB → 296 MB** *(Next.js `output: "standalone"`, non-root `nextjs` user)*
    *   `1065925/goalforge-backend`: **736.4 MB → 603 MB** *(2-stage `python:3.12-slim`, non-root `appuser`)*
*   **Security fixes:** Fernet encryption for `resume_text_encrypted` (`ENCRYPTION_KEY`), hardened `TenantMiddleware` (ignores spoofed unauthenticated `X-Organization-Id` headers), `COOKIE_SECURE` setting, batched dependency lookups, `sqlalchemy[asyncio]` fix for Linux CI/Docker, and structured logging across `backend/app/`.
*   **GitHub Actions:** Automated CI (`74/74` backend pytest tests, ESLint, Vitest, Docker builds) + [docker-publish.yml](.github/workflows/docker-publish.yml) workflow for automated Docker Hub publishing and README syncing.

---

## System Architecture

GoalForge AI runs as a unified monorepo. On Vercel, the FastAPI backend deploys as serverless functions alongside the Next.js frontend. In Docker Compose, both services run as isolated non-root containers backed by PostgreSQL 16, Redis, and optional Ollama. For sensitive local AI tasks, the browser communicates directly with local Ollama to avoid backend data egress.

<p align="center">
  <img src="SYSTEM%20ARCHITECTURE.png" alt="System Architecture">
</p>

---

## Core Features

### 1. Role-Based Workspaces
Tailored views for **Super Admin**, **Admin**, **Manager**, and **Employee** roles — enforced on both API endpoints and the frontend `RequireRole` wrapper.

### 2. Unified Team Hierarchy & Stats
Structured reporting chain (`Super Admin → Admin → Manager → Employee`) with team progress rollups, active/idle tracking, and org-wide visibility.

### 3. Intelligent Goal Lifecycle
Create goals with priorities, deadlines, and weightage; break them into milestones; manage approvals, escalations, and automatic upward progress cascades from targets to tasks to goals.

### 4. Dual-Engine Hybrid AI Coach
*   **Cloud Mode (Google Gemini):** Goal refinement, milestone generation, resume parsing, and explainable auto-assignment.
*   **Local Mode (Ollama):** Direct browser-to-local inference for privacy and zero API cost.
*   **Bring Your Own Key (BYOK):** Personal Gemini API keys stored in httpOnly cookies (`custom_gemini_key`).
*   **Rate Limiting:** Redis sliding-window rate limits (with in-memory fallback) on AI, auth, registration, and contact routes.

### 5. Enterprise Workforce Intelligence
*   **Strategic Objective Alignment Trees** & **Target → Task → Goal Cascades**
*   **Task Dependency DAGs** with cycle detection & downstream slip-impact analysis
*   **Dynamic Skill Graph & Encrypted Resume Parsing** (PDF/DOCX)
*   **Predictive Analytics & Burnout Detection** + workload heatmaps, capacity planning, and gamification

### 6. Security Posture
*   Separated `JWT_SECRET_KEY`, `AUDIT_HMAC_KEY`, and `ENCRYPTION_KEY`
*   Fernet symmetric encryption for stored resume text + bcrypt password hashing
*   httpOnly `SameSite=Strict` cookies (`COOKIE_SECURE`), timing-safe `/metrics` (`hmac.compare_digest`), critical-action OTP verification, and immutable HMAC-chained audit logs guarded by DB triggers

---

## Technology Stack

### Frontend
*   **Framework:** Next.js 16 (App Router, Standalone Docker Build) & React 19
*   **Styling & Motion:** Tailwind CSS v4, `Geist` / `Geist Mono` / `Outfit`, `motion` (reduced-motion aware)
*   **UI & Data:** Radix UI, Recharts, Lucide Icons

### Backend
*   **Framework:** FastAPI (Python 3.12+)
*   **ORM & Migrations:** SQLAlchemy 2 Async (`sqlalchemy[asyncio]`, `asyncpg`) + Alembic
*   **Security:** `python-jose` (JWT), `bcrypt`, `cryptography` (Fernet), CSPRNG OTP, Redis rate limiting

### Infrastructure
*   **Database & Cache:** PostgreSQL 16 (SQLite dev fallback) + Redis
*   **Containers:** Multi-stage Docker Hub images (`1065925/goalforge-frontend` **296 MB**, `1065925/goalforge-backend` **603 MB**)
*   **CI/CD & Hosting:** GitHub Actions + Vercel (Next.js + FastAPI Services)

---

## Quick Start Guide

### Prerequisites
*   Node.js (v20+)
*   Python (3.11+)
*   PostgreSQL (v16+) or Docker Desktop
*   Ollama *(optional, for private local AI)*

### 1. Clone the Repository
```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
```

### 2. Running with Docker (Recommended)
Pull the slim prebuilt images from Docker Hub (`1065925/goalforge-frontend` & `1065925/goalforge-backend`) or build from source:
```bash
# Pull published Docker Hub images
docker compose pull && docker compose up -d

# Or build locally
docker compose up --build -d
```
*   **Frontend:** http://localhost:3000
*   **Backend API:** http://localhost:8000 (Docs: http://localhost:8000/docs)
*   **PostgreSQL:** `localhost:5433` *(mapped from container `5432` to avoid host conflicts)*

### 3. Manual Local Setup

#### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### Frontend
```bash
cd frontend
npm ci
npm run dev -- --port 3000
```

---

## Key Environment Variables

See [backend/.env.example](backend/.env.example) for the complete template:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` / `DATABASE_URL_SYNC` | PostgreSQL connection URL (required when `DEBUG=False`) |
| `SECRET_KEY` / `JWT_SECRET_KEY` / `AUDIT_HMAC_KEY` | Separated signing and HMAC audit secrets |
| `ENCRYPTION_KEY` | Optional dedicated key for Fernet resume encryption |
| `COOKIE_SECURE` | Override cookie `Secure` flag (defaults to `not DEBUG`) |
| `METRICS_TOKEN` | Bearer token guarding `/metrics` in production |
| `CORS_ORIGINS` | Comma-separated allowed browser origins (no `*` in prod) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM_EMAIL` | SMTP relay for OTP login, approvals, and contact form |
| `CONTACT_EMAIL` | Destination inbox for public `/contact` submissions |
| `DEMO_MODE` | Enables preview OTP response when SMTP is unset (blocked when `DEBUG=False`) |

---

## Ollama Local AI CORS Configuration

Allow your browser frontend to call local Ollama directly:
*   **Windows (PowerShell):** `[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'User')` *(then restart Ollama)*
*   **macOS / Linux:** `OLLAMA_ORIGINS="*" ollama serve`

---

## Demo Access Credentials

*   **Super Administrator:** `[Hidden for Security]`
*   **Administrator:** `admin1@goalforge.ai` | `password123`
*   **L1 Manager:** `manager1@goalforge.ai` | `password123`
*   **Employee:** `employee1@goalforge.ai` | `password123`

---

## License

Released under the [MIT License](LICENSE). Built by Harshit Sharma & GoalForge Devs.
