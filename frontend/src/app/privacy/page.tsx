import { PublicLayout } from "@/components/layout/PublicLayout"

export const metadata = {
  title: "Privacy Policy — GoalForge AI",
  description: "How GoalForge AI handles cookies, resumes, AI prompts, and contact inquiries.",
}

const SECTIONS = [
  {
    title: "1. Data We Store",
    body: "When an account is created, GoalForge AI stores your name, email address, role, department, and goals/milestones inside the deployment's configured database (PostgreSQL in production, SQLite in local dev). Self-hosted instances store all data strictly within infrastructure controlled by the deployer.",
  },
  {
    title: "2. Session Cookies & BYOK Keys",
    body: "Authentication uses an httpOnly, SameSite=Strict cookie (`access_token`) to prevent XSS token theft. If you provide a personal Google Gemini API key (Bring Your Own Key), it is stored in an httpOnly cookie (`custom_gemini_key`) and forwarded per request over HTTPS.",
  },
  {
    title: "3. Resume Uploads & Encryption",
    body: "Uploaded PDF/DOCX resumes are parsed to extract baseline skills and experience. Extracted resume text stored in the database is encrypted at rest using Fernet symmetric encryption.",
  },
  {
    title: "4. Cloud Gemini vs. Local Ollama",
    body: "When Cloud Mode (Google Gemini) is selected, prompts needed for milestone generation, skill parsing, or auto-assignment are sent to Google's Gemini API. When Local Mode (Ollama) is selected, inference communicates directly with your local/self-hosted Ollama endpoint with zero third-party egress.",
  },
  {
    title: "5. Audit Trails",
    body: "Security-relevant actions (logins, role approvals, impersonation events, and deletions) are recorded in immutable, HMAC-chained audit logs to support organizational compliance and incident review.",
  },
  {
    title: "6. Contact Form Inquiries",
    body: "Messages submitted through the `/contact` page are validated, rate-limited, and forwarded via SMTP to the maintainer's configured inbox solely to respond to your inquiry.",
  },
]

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Legal
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Privacy Policy</h1>
          <p className="text-xs text-muted-foreground">Effective date: December 31, 2026</p>
        </header>

        <div className="space-y-7">
          {SECTIONS.map((s) => (
            <section key={s.title} className="space-y-2">
              <h2 className="text-base font-semibold text-foreground">{s.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>
      </article>
    </PublicLayout>
  )
}
