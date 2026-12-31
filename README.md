# GoalForge AI

<p align="center">
  <strong>The AI-Powered Workforce Intelligence &<br>Performance Management Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Ollama-Local%20AI-orange?style=for-the-badge&logo=ollama" alt="Ollama" />
  <img src="https://img.shields.io/docker/pulls/1065925/goalforge-frontend?style=for-the-badge&logo=docker&label=Frontend%20Pulls" alt="Docker Hub Frontend Pulls" />
  <img src="https://img.shields.io/docker/pulls/1065925/goalforge-backend?style=for-the-badge&logo=docker&label=Backend%20Pulls" alt="Docker Hub Backend Pulls" />
</p>

---

## Overview

GoalForge AI is an advanced, highly scalable OKR (Objectives and Key Results) and Performance Management platform. Built for modern teams, it enables employees to set ambitious goals, managers to oversee progress, and administrators to gain system-wide insights.

What sets GoalForge AI apart is its Dual-Engine Hybrid AI System. You can leverage Google Gemini for cloud-based reasoning, or run locally via Ollama for absolute privacy and zero-cost inference. Combined with our intelligent burnout and goal prediction heuristics, GoalForge AI acts as a proactive coach for your entire organization.

---

## System Architecture

GoalForge AI operates as a unified platform. The FastAPI backend is deployed directly onto Vercel as Serverless Functions, seamlessly integrated with the Next.js frontend. This creates a highly performant, zero-config monorepo architecture. Meanwhile, the Next.js frontend communicates directly with your local Ollama engine for private local AI tasks, entirely bypassing backend infrastructure when dealing with sensitive local queries.

<p align="center">
  <img src="SYSTEM%20ARCHITECTURE.png" alt="System Architecture">
</p>



---

## Core Features

### 1. Role-Based Workspaces
Every user receives a tailored experience based on their permissions. Employees can draft goals, track milestones, and converse with their AI Coach. Managers are provided a dedicated portal to approve goals, escalate risks, and monitor workload. Administrators retain full control over the directory, security settings, and system metrics.

### 2. Unified Team Hierarchy & Stats
A rigid, deeply integrated reporting structure (Super Admin -> Admin -> Manager -> Employee). Super Admins securely govern administrative domains, Admins organize managerial portfolios, and Managers oversee their direct reports. The **Teams Hub** aggregates real-time metrics—goals, assigned tasks, progression statistics, and 'Idle' tracking—giving leadership absolute visibility into organizational performance at every level.

### 3. Intelligent Goal Lifecycle
Create dynamic goals with defined priorities, deadlines, and alignment weights. Break them down into interactive milestones that automatically calculate progress. A strict approval pipeline ensures teams stay perfectly aligned with management expectations.

### 4. Dual-Engine Hybrid AI Coach
A powerful performance assistant built with flexibility in mind. 
*   **Cloud Mode (Google Gemini)**: Refine goals, create action plans, parse resumes, and auto-assign tasks using the fast Gemini 2.5 models. Requests are securely routed through the backend or passed end-to-end securely from the browser.
*   **Local Mode (Ollama)**: Communicate directly from the browser to your local machine. We bypass strict browser CORS preflight restrictions using text/plain payload streaming, allowing secure localhost connections even from production environments. 
*   **Bring Your Own Key**: Users can securely store their own Gemini API keys in the browser. This key is end-to-end encrypted in transit and seamlessly overrides the application default, allowing individual team members to utilize their personal AI quotas for tasks like Skill Parsing and Auto Assignment directly from the UI.
*   **Anti-Spam Rate-Limiter**: Enforces a strict 12-second client-side cooldown between consecutive local requests to protect local hardware from high-load spikes.

### 5. Enterprise Workforce Intelligence
*   **Target to Goal Cascades**: Seamlessly break down large organizational targets into manager tasks, and further into employee goals, with automatic upward progress synchronization.
*   **Multi-Assignee Tasks**: Break silos by assigning critical tasks to multiple cross-functional team members simultaneously, with unified progress tracking.
*   **AI Auto-Assignment**: Explainable AI evaluates historic completion rates, current workload, and required skills to intelligently match managers to targets and employees to tasks.
*   **Dynamic Skill Graph**: Skills evolve based on completed tasks, resulting in a verified confidence score for every capability an employee holds.
*   **Automated Resume Parsing**: Instantly extract baseline skills and experience from uploaded PDFs or DOCX files natively into the skill profile using your choice of local or cloud AI models.
*   **Predictive Analytics**: The system evaluates update frequency, milestone density, and deadlines to calculate the likelihood of success. The Burnout Risk Detection system scans for over-allocation and high-priority concentrations, alerting managers proactively.

### 6. Enterprise-Grade Security
Engineered to adhere to high-grade corporate security standards:
*   **Cryptographic Key Separation**: Distinct `JWT_SECRET_KEY` and `AUDIT_HMAC_KEY` configurations ensure that credential rotations do not break the immutability of historic database audit logs.
*   **Timing-Attack Resistance**: Critical authentication endpoints (e.g., Prometheus metrics) utilize `hmac.compare_digest()` for secure token evaluation.
*   **Consistent Reverse Proxy Trust**: Safely resolves client IPs via `X-Forwarded-For` and `X-Real-IP` behind trusted edge networks (Vercel/Render) to accurately enforce Redis sliding-window rate limits on AI models.
*   Secure passwordless email authentication via SMTP, protected by brute-force progressive lockouts.
*   **Critical Action OTPs**: Highly sensitive actions like user deletion are safeguarded by out-of-band OTP confirmation enforced at both the API boundary and the frontend application layer.
*   All routes are guarded by Dual-Enforced Role Isolation (RBAC) checking JWT signatures at multiple layers, powered by a strict `RequireRole` React Higher-Order Component on the frontend.
*   Explicit protections against IDOR vulnerabilities and stringent data-ownership checks across milestones, check-ins, and performance narratives.
*   Secure identity impersonation allowing administrators to seamlessly assume user identities for debugging, utilizing strict cookie path scoping and role-based redirection.
*   Live platform telemetry endpoints powered by `psutil` reporting real-time system metrics, heavily guarded by Bearer token access.
*   Pydantic data validation with aggressive input sanitization to prevent XSS.
*   Cryptographic audit trails for all critical operations, aggressively blocking unauthorized `UPDATE` or `DELETE` manipulations at the database level.

---

## Technology Stack

### Frontend
*   **Framework**: Next.js 16 (App Router, Standalone Docker Build) & React 19
*   **Styling & Motion**: Tailwind CSS v4, Geist / Geist Mono typography, `motion` (reduced-motion aware)
*   **State Management and Utilities**: React Hooks, Recharts, Lucide Icons, Radix UI

### Backend
*   **Framework**: FastAPI (Python 3.11+)
*   **Database ORM**: SQLAlchemy (Asynchronous execution with asyncpg)
*   **Security**: JOSE (JWT authentication), bcrypt (password hashing), CORS Middleware, Python secrets (CSPRNG OTP)

### Infrastructure
*   **Database**: PostgreSQL 16
*   **Orchestration**: Multi-stage Docker Compose
*   **CI/CD Pipeline**: Fully automated GitHub Actions workflow executing ESLint verifications, Pytest backend coverage, Docker dry-runs, and Continuous Deployment on pushes to `main`.
*   **Production Hosting**: Unified Monorepo via Vercel (Next.js Frontend + FastAPI Serverless Functions).

---

## Quick Start Guide

### Prerequisites
Make sure you have the following installed on your machine:
*   Node.js (v18+)
*   Python (3.11+)
*   PostgreSQL (v16+) (Or Docker)
*   Ollama (Optional, for local private AI capability)

### 1. Clone the Repository
```bash
git clone https://github.com/beastspirit2005/GoalForge_Ai-.git
cd GoalForge-Ai
```

### 2. Running with Docker (Recommended)
You can pull the prebuilt multi-stage images from Docker Hub (`1065925/goalforge-frontend` & `1065925/goalforge-backend`) or build locally:
```bash
# Use published Docker Hub images
docker compose pull && docker compose up -d

# Or build from source
docker compose up --build -d
```
The frontend will be available at http://localhost:3000 and the backend API at http://localhost:8000. PostgreSQL is mapped to port 5433 on your host to avoid conflicts.

### 3. Manual Local Installation

#### Database Setup
Open your PostgreSQL terminal and create the database:
```sql
CREATE DATABASE goalforge;
```

#### Backend Setup
1. Navigate to the backend directory: `cd backend`
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell): venv\Scripts\Activate.ps1
   # On Linux/macOS: source venv/bin/activate
   ```
3. Install dependencies: `pip install -r requirements.txt`
4. Run the database seed script to add standard roles and starter data: `python scripts/seed.py`
5. Start the FastAPI server: `uvicorn app.main:app --reload --port 8000`

#### Frontend Setup
1. Navigate to the frontend directory: `cd frontend`
2. Install dependencies: `npm install`
3. Run the development server: `npm run dev -- --port 3000`
4. Access the web interface at http://localhost:3000

---

## Production vs. Demo Gating (DEMO_MODE)

For security compliance, GoalForge AI restricts the exposure of One-Time Password (OTP) codes in API responses. By default, OTP codes are never returned in HTTP responses. Attempting to request an OTP when SMTP is unconfigured will result in a 500 error, enforcing secure transactional mail pathways in production.

To run interactive preview deployments without email relays, set the following environment variable in the backend:
```env
DEMO_MODE=TRUE
```
When active, the backend returns the generated OTP code directly in the response payload for easy local testing.

---

## Ollama Local AI CORS Configuration

To allow the browser frontend to make local inference calls directly to your machine's Ollama server, avoiding proxy latencies, you must allow CORS origins in Ollama.

*   **Windows**: Close Ollama, open PowerShell, run `[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'User')`, and launch Ollama again.
*   **macOS / Linux**: Run Ollama with the environment variable set: `OLLAMA_ORIGINS="*" ollama serve`

---

## Demo Access Credentials

Get started instantly using our pre-seeded simulation profiles:

*   **Super Administrator**: `[Hidden for Security]` | `[Hidden for Security]`
*   **Administrator**: `admin1@goalforge.ai` | `password123`
*   **L1 Manager**: `manager1@goalforge.ai` | `password123`
*   **Employee**: `employee1@goalforge.ai` | `password123`

---

## License

GoalForge AI is built for professional OKR tracking, advanced interactive dashboards, and modern cloud deployment demonstration. All Rights Reserved. Built by GoalForge Devs.
