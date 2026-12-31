![GoalForge AI](https://raw.githubusercontent.com/beastspirit2005/GoalForge_Ai-/main/frontend/src/app/icon.png)

# GoalForge AI — Frontend (v3.1)

[![Version](https://img.shields.io/badge/Version-3.1-4F46E5)](https://github.com/beastspirit2005/GoalForge_Ai-)
[![License](https://img.shields.io/badge/License-MIT-green)](https://github.com/beastspirit2005/GoalForge_Ai-/blob/main/LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![Image Size](https://img.shields.io/badge/Image%20Size-296%20MB-2496ED?logo=docker&logoColor=fff)](https://hub.docker.com/r/1065925/goalforge-frontend)

Slim standalone Next.js 16 + React 19 frontend for **GoalForge AI** — an open-source OKR, goal alignment, and workforce performance intelligence platform featuring role-based workspaces (Super Admin, Admin, Manager, Employee) and a dual-engine AI coach (Google Gemini cloud + private local Ollama).

> **Note:** Designed to run alongside [`1065925/goalforge-backend`](https://hub.docker.com/r/1065925/goalforge-backend), PostgreSQL 16, and optionally Redis and Ollama. Optimized multi-stage image (**2.2 GB → 296 MB**, non-root `nextjs` user).

---

## Quick Start (Full Stack)

```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
docker compose pull && docker compose up -d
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
| `API_PROXY_TARGET` | Build ARG & Runtime ENV | `http://backend:8000` | Internal backend URL for Next.js SSR fetches and `/api/*` rewrites (baked in at build time). |
| `NEXT_PUBLIC_API_URL` | Optional Build ARG | *(empty — uses `/api`)* | Explicit public backend base URL if not proxying through `/api`. |

---

## What's New in v3.1

- **Strategic Objectives Alignment Tree (`/admin/objectives`):** Interactive collapsible **Objective → Target → Task → Goal** rollup tree with live progress bars, KPI strip, create/delete modals, and target linking.
- **Task Dependency DAG & Slip-Impact Simulator (`/manager/dependencies`):** Blocked-task alerts, cycle-safe dependency links, and click-to-simulate downstream delay impact (`+Nd`).
- **Quarterly Goal Cycles (`/admin/cycles`) & Navbar Cycle Pill:** Manage planning cycles with a single active cycle and live goal-count/completion rollups.
- **DB-Backed Notifications Bell:** Live navbar notification inbox with 60s serverless-safe polling, per-item mark-read, and mark-all-read.
- **Role-Scoped Global `⌘K` Search:** Command palette searching goals, tasks, targets, strategic objectives, and users while respecting RBAC visibility.
- **Public Launch Pack & SEO:** Custom `404` / `error` / `global-error`, `/about`, `/contact` (SMTP forwarding + honeypot spam protection), `/support` (searchable FAQ), `/security`, `/privacy`, `/terms`, `robots.txt`, and `sitemap.xml`.
- **Light & Dark Mode Contrast Polish:** Neutral surface tokens (`Geist` / `Geist Mono` / `Outfit`), collapsible `w-60 ↔ w-16` sidebar, dynamic breadcrumbs, and semantic contrast fixes across dashboards and secondary admin/manager/employee pages.
- **Motion & Branded Loaders:** `motion` primitives (`reducedMotion="user"`), animated `BrandLoader`, route-matched `loading.tsx` skeletons, staged `AiThinkingState`, and `2px` top `RouteProgressBar`.

---

## Core Features

- Role-based dashboards for **Employees**, **Managers**, **Admins**, and **Super Admins**
- Goal & milestone lifecycle with approval queues, escalations, and upward progress cascades
- Hybrid AI Buddy supporting **Google Gemini** (including BYOK) and direct browser-to-**Ollama** local inference
- Workload heatmaps, capacity planning & simulator, predictive burnout risk, skill profiles, gamification, and audit trails
- Multi-stage standalone production build running as non-root `nextjs` user

---

## Source & License

- **Source code:** https://github.com/beastspirit2005/GoalForge_Ai-
- **Backend image:** https://hub.docker.com/r/1065925/goalforge-backend
- **License:** MIT
