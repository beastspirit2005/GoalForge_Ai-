# GoalForge AI — Backend API

[![GitHub](https://img.shields.io/badge/GitHub-beastspirit2005%2FGoalForge__Ai---181717?logo=github)](https://github.com/beastspirit2005/GoalForge_Ai-)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=fff)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=fff)](https://www.python.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=fff)](https://www.postgresql.org/)

FastAPI backend for **GoalForge AI** — an AI-powered OKR, goal alignment, and workforce performance intelligence platform. Provides role-based APIs, target-to-goal progress cascades, burnout & risk predictions, resume skill parsing, task dependency DAG management, and immutable HMAC-signed audit trails.

> **Note:** Pair with [`1065925/goalforge-frontend`](https://hub.docker.com/r/1065925/goalforge-frontend) for the full web application.

---

## Quick Start (Full Stack)

```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
docker compose up -d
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

## Environment Variables

| Variable | Required in Prod | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `sqlite+aiosqlite:///./goalforge.db` | Async PostgreSQL URL (`postgresql+asyncpg://...`). SQLite is blocked when `DEBUG=False`. |
| `SECRET_KEY` | Yes | *(dev placeholder)* | Master secret key (must be changed when `DEBUG=False`). |
| `JWT_SECRET_KEY` | Recommended | `SECRET_KEY` | Dedicated signing key for JWT tokens. |
| `AUDIT_HMAC_KEY` | Recommended | `SECRET_KEY` | Dedicated HMAC key for immutable audit log verification. |
| `METRICS_TOKEN` | Yes | *(empty)* | Bearer token protecting `/metrics` for non-local access when `DEBUG=False`. |
| `CORS_ORIGINS` | Yes | *(empty)* | Comma-separated allowed browser origins (wildcard `*` blocked when `DEBUG=False`). |
| `DEBUG` | No | `False` | Enable development mode (`True` enables relaxed local defaults). |
| `DEMO_MODE` | No | `False` | Returns OTP in API responses for previews without SMTP (blocked when `DEBUG=False`). |
| `GEMINI_API_KEY` | Optional | *(empty)* | Google Gemini API key for cloud AI features. |
| `OLLAMA_HOST` | Optional | `http://ollama:11434` | Local Ollama endpoint for private inference. |
| `REDIS_URL` | Optional | *(empty)* | Redis URL for distributed sliding-window rate limiting (in-memory fallback if unset). |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM_EMAIL` / `SMTP_FROM_NAME` | Optional | *(empty / `587`)* | SMTP relay settings for email OTP login and approval notifications. |

---

## Key Endpoints

- `/health` — service health, database ping, and memory usage
- `/metrics` — Prometheus metrics (localhost or Bearer `METRICS_TOKEN`)
- `/auth/*` — login, signup, OTP verification, session restore, impersonation status
- `/goals/*`, `/targets/*`, `/tasks/*`, `/checkins/*` — OKR and cascade lifecycle
- `/strategic-objectives/*` — corporate objective alignment trees
- `/dependencies/*` — task dependency DAG, cycle prevention, and impact analysis
- `/ai/*`, `/ai-recommend/*`, `/skills/*` — milestone generation, auto-assign, and resume parsing
- `/workload/*`, `/risk/*`, `/capacity/*`, `/gamification/*` — workforce intelligence

---

## Security Notes

- In production (`DEBUG=False`), startup enforces PostgreSQL, explicit `CORS_ORIGINS`, non-default `SECRET_KEY`, `METRICS_TOKEN`, and disables `DEMO_MODE`.
- Do **not** expose default demo credentials or secrets in public deployments.

---

## Source & Support

- **Source code:** https://github.com/beastspirit2005/GoalForge_Ai-
- **Frontend image:** https://hub.docker.com/r/1065925/goalforge-frontend
