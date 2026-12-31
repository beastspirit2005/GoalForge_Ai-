import Link from "next/link"
import { KeyRound, Lock, Shield, ShieldCheck, Activity, FileCheck2 } from "lucide-react"
import { PublicLayout } from "@/components/layout/PublicLayout"
import { Button } from "@/components/ui/button"

export const metadata = {
  title: "Security — GoalForge AI",
  description: "Security architecture, encryption, access control, and disclosure policy.",
}

const CONTROLS = [
  {
    icon: KeyRound,
    title: "Cryptographic key separation",
    detail:
      "Separate JWT_SECRET_KEY, AUDIT_HMAC_KEY, and ENCRYPTION_KEY settings allow token rotations without invalidating historic audit signatures or encrypted files.",
  },
  {
    icon: Lock,
    title: "Encrypted sensitive fields",
    detail:
      "Extracted resume text is encrypted at rest using Fernet symmetric encryption. Passwords are hashed with bcrypt, and sessions use httpOnly SameSite=Strict cookies.",
  },
  {
    icon: Shield,
    title: "Dual-layer RBAC & tenant hardening",
    detail:
      "Every endpoint validates role and record ownership server-side. TenantMiddleware never trusts spoofed X-Organization-Id headers on unauthenticated requests.",
  },
  {
    icon: ShieldCheck,
    title: "Critical-action OTP & lockouts",
    detail:
      "High-impact operations require out-of-band OTP confirmation. Login OTP endpoints enforce progressive lockouts against brute-force attempts.",
  },
  {
    icon: FileCheck2,
    title: "Immutable audit trails",
    detail:
      "Audit logs are HMAC-chained and protected by database-level triggers blocking unauthorized UPDATE or DELETE operations.",
  },
  {
    icon: Activity,
    title: "Rate limiting & timing-safe metrics",
    detail:
      "Redis-backed sliding-window rate limits (with in-memory fallback) guard AI, auth, registration, and contact endpoints. /metrics uses hmac.compare_digest().",
  },
]

export default function SecurityPage() {
  return (
    <PublicLayout>
      <div className="space-y-12">
        <section className="max-w-2xl space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Security & Trust
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Engineered for safe self-hosted & cloud operation
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Overview of the authentication, encryption, isolation, and audit controls enforced in
            GoalForge AI.
          </p>
        </section>

        <section className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="bg-card p-6">
              <Icon className="h-4 w-4 text-primary" />
              <h2 className="mt-4 text-sm font-medium text-foreground">{title}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{detail}</p>
            </div>
          ))}
        </section>

        <section className="surface-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Responsible vulnerability disclosure</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Found a security issue? Report it privately via the contact form using the Security
              Disclosure topic.
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/contact?topic=security">Report privately</Link>
          </Button>
        </section>
      </div>
    </PublicLayout>
  )
}
