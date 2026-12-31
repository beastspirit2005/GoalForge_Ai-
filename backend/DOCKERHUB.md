![GoalForge AI](https://raw.githubusercontent.com/beastspirit2005/GoalForge_Ai-/main/frontend/src/app/icon.png)

# GoalForge AI — Backend API (v3.1)

[![Version](https://img.shields.io/badge/Version-3.1-4F46E5)](https://github.com/beastspirit2005/GoalForge_Ai-)
[![License](https://img.shields.io/badge/License-MIT-green)](https://github.com/beastspirit2005/GoalForge_Ai-/blob/main/LICENSE)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=fff)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=fff)](https://www.python.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=fff)](https://www.postgresql.org/)
[![Image Size](https://img.shields.io/badge/Image%20Size-603%20MB-2496ED?logo=docker&logoColor=fff)](https://hub.docker.com/r/1065925/goalforge-backend)

Slim multi-stage FastAPI backend for **GoalForge AI** — an open-source OKR, goal alignment, and workforce performance intelligence platform. Provides RBAC-protected REST APIs, target-to-goal progress cascades, burnout & risk predictions, encrypted resume skill parsing, task dependency DAG management, and immutable HMAC-signed audit trails.

> **Note:** Pair with [`1065925/goalforge-frontend`](https://hub.docker.com/r/1065925/goalforge-frontend) for the full web application. Optimized 2-stage `python:3.12-slim` image (**736.4 MB → 603 MB**, non-root `appuser`).

---

## Quick Start (Full Stack)

```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
docker compose pull && docker compose up -d
```

- **API Base:** `http://localhost:8000`
- **Health Check:** `http://localhost:8000/health`
- **OpenAPI / Swagger UI:** `http://localhost:8000/docs`

---

## Run Standalone

```bash
docker run -d \
  --name goalforge-backend \
  -p 8000:8000 \
  -e DEBUG=True \
  -e DATABASE_URL=postgresql+asyncpg://postgres:postgres@host.docker.internal:5432/goalforge \
  -e SECRET_KEY=replace-with-a-strong-random-secret \
  -e CORS_ORIGINS=http://localhost:3000 \
  1065925/goalforge-backend:latest
```

---

## What's New in v3.1

- **DB-Backed Notifications API (`/notifications`):** Owner-scoped inbox, IDOR-protected `PATCH /notifications/{id}/read`, and `POST /notifications/read-all`.
- **Quarterly Goal Cycles API (`/cycles`):** Full CRUD lifecycle (`create`, `update`, `activate`, `close`, `/active`) enforcing a single active cycle with live goal counts and completion rollups.
- **Role-Scoped Global Search API (`/search`):** Searches goals, tasks, targets, strategic objectives, and users while strictly enforcing RBAC visibility.
- **Public Contact Forwarding (`POST /contact`):** Forwards public inquiries via SMTP to `CONTACT_EMAIL` with `Reply-To`, HTML escaping, CRLF injection stripping, honeypot trap, and `5 req / 15 min / IP` rate limiting.
- **Security & Reliability Hardening:**
  - Fernet encryption for `resume_text_encrypted` (`ENCRYPTION_KEY`)
  - Hardened `TenantMiddleware` (ignores spoofed unauthenticated `X-Organization-Id` headers)
  - Configurable `COOKIE_SECURE` flag (defaults to `not DEBUG`)
  - Batched dependency queries & DFS cycle prevention
  - Structured logging across `backend/app/` and `sqlalchemy[asyncio]` packaging fix
  - `74/74` passing pytest tests in CI with zero SQLAlchemy `SAWarning`s

---

## Environment Variables

| Variable | Required in Prod | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `sqlite+aiosqlite:///./goalforge.db` | Async PostgreSQL URL (`postgresql+asyncpg://...`). SQLite is blocked when `DEBUG=False`. |
| `SECRET_KEY` | Yes | *(dev placeholder)* | Master secret key (must be changed when `DEBUG=False`). |
| `JWT_SECRET_KEY` | Recommended | `SECRET_KEY` | Dedicated signing key for JWT tokens. |
| `AUDIT_HMAC_KEY` | Recommended | `SECRET_KEY` | Dedicated HMAC key for immutable audit log verification. |
| `ENCRYPTION_KEY` | Recommended | *(derived)* | Optional dedicated key for Fernet symmetric resume encryption. |
| `COOKIE_SECURE` | No | `not DEBUG` | Override `Secure` flag on auth cookies. |
| `METRICS_TOKEN` | Yes | *(empty)* | Bearer token protecting `/metrics` for non-local access when `DEBUG=False`. |
| `CORS_ORIGINS` | Yes | *(empty)* | Comma-separated allowed browser origins (wildcard `*` blocked when `DEBUG=False`). |
| `DEBUG` | No | `False` | Enable development mode (`True` enables relaxed local defaults). |
| `DEMO_MODE` | No | `False` | Returns OTP in API responses for previews without SMTP (blocked when `DEBUG=False`). |
| `GEMINI_API_KEY` | Optional | *(empty)* | Google Gemini API key for cloud AI features. |
| `OLLAMA_HOST` | Optional | `http://ollama:11434` | Local Ollama endpoint for private inference. |
| `REDIS_URL` | Optional | *(empty)* | Redis URL for distributed sliding-window rate limiting (in-memory fallback if unset). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM_EMAIL` / `SMTP_FROM_NAME` | Optional | *(empty / `587`)* | SMTP relay settings for email OTP login, approvals, and contact form forwarding. |
| `CONTACT_EMAIL` | Optional | *(empty)* | Destination inbox for public `/contact` form submissions. |

---

## Key Endpoints

- `/health` — service health, database ping, and memory usage
- `/metrics` — Prometheus metrics (localhost or timing-safe Bearer `METRICS_TOKEN`)
- `/auth/*` — login, signup, OTP verification, session restore, impersonation status
- `/notifications/*` — owner-scoped notification feed & read actions
- `/cycles/*` — quarterly goal cycle lifecycle & active cycle rollup
- `/search` — role-scoped global search across workspace entities
- `/contact` — rate-limited SMTP contact forwarding endpoint
- `/goals/*`, `/targets/*`, `/tasks/*`, `/checkins/*` — OKR and cascade lifecycle
- `/strategic-objectives/*` — corporate objective alignment trees
- `/dependencies/*` — task dependency DAG, DFS cycle prevention, and slip-impact analysis
- `/ai/*`, `/ai-recommend/*`, `/skills/*` — milestone generation, auto-assign, and encrypted resume parsing
- `/workload/*`, `/risk/*`, `/capacity/*`, `/gamification/*` — workforce intelligence

---

## Security Notes

- In production (`DEBUG=False`), startup enforces PostgreSQL, explicit `CORS_ORIGINS`, non-default `SECRET_KEY`, `METRICS_TOKEN`, and disables `DEMO_MODE`.
- Runs as non-root `appuser` inside a slim multi-stage container.
- Do **not** expose default demo credentials or secrets in public deployments.

---

## Source & License

- **Source code:** https://github.com/beastspirit2005/GoalForge_Ai-
- **Frontend image:** https://hub.docker.com/r/1065925/goalforge-frontend
- **License:** MIT
