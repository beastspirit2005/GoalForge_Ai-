import { PublicLayout } from "@/components/layout/PublicLayout"

export const metadata = {
  title: "Terms of Service — GoalForge AI",
  description: "Terms governing use of GoalForge AI hosted and self-hosted deployments.",
}

const SECTIONS = [
  {
    title: "1. Acceptable Use",
    body: "You agree to use GoalForge AI lawfully and not attempt to bypass authentication, role-based access controls, rate limits, or audit logging protections.",
  },
  {
    title: "2. Self-Hosted Deployments",
    body: "Organizations running GoalForge AI via Docker or source deployment are responsible for configuring production secrets (`SECRET_KEY`, `JWT_SECRET_KEY`, `AUDIT_HMAC_KEY`, `ENCRYPTION_KEY`, `METRICS_TOKEN`), TLS termination, backups, and user access approvals.",
  },
  {
    title: "3. AI-Generated Recommendations",
    body: "GoalForge AI provides AI-assisted milestone drafts, risk predictions, and task assignment recommendations. These outputs are advisory; managers and administrators remain responsible for reviewing and approving final performance decisions.",
  },
  {
    title: "4. Account Governance",
    body: "Administrators may approve, suspend, or deactivate accounts within their workspace in accordance with internal company policies. Sensitive administrative operations may require out-of-band OTP confirmation.",
  },
  {
    title: "5. Availability & Warranty",
    body: "The software is provided on an \"as is\" basis without warranties of uninterrupted availability. For production issues or questions, reach out via `/contact` or GitHub Issues.",
  },
]

export default function TermsPage() {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 border-b border-border pb-6">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Legal
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Terms of Service
          </h1>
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
