import Link from "next/link"
import { ArrowRight, Container, Cpu, GitBranch, ShieldCheck } from "lucide-react"
import { PublicLayout } from "@/components/layout/PublicLayout"
import { Button } from "@/components/ui/button"

export const metadata = {
  title: "About — GoalForge AI",
  description: "Mission, architecture, and principles behind GoalForge AI.",
}

const PILLARS = [
  {
    icon: GitBranch,
    title: "Alignment from top to bottom",
    detail:
      "Connect corporate strategic objectives to department targets, tasks, and individual employee goals with automatic upward progress rollups.",
  },
  {
    icon: Cpu,
    title: "Dual-engine hybrid AI",
    detail:
      "Use Google Gemini (server key or personal BYOK) for fast cloud reasoning, or route directly to your local Ollama server for zero-egress privacy.",
  },
  {
    icon: ShieldCheck,
    title: "Built-in operational trust",
    detail:
      "Dual-layer RBAC, critical-action OTP verification, Fernet-encrypted resumes, rate limiting, and immutable HMAC-signed audit trails.",
  },
  {
    icon: Container,
    title: "Self-hostable anywhere",
    detail:
      "Run the full stack via multi-stage Docker images (PostgreSQL 16, Redis, optional Ollama) or deploy seamlessly on Vercel and Render.",
  },
]

const STACK = [
  { label: "Frontend", value: "Next.js 16 · React 19 · Tailwind v4" },
  { label: "Backend", value: "FastAPI · Python 3.12 · SQLAlchemy Async" },
  { label: "Database & Cache", value: "PostgreSQL 16 · SQLite (dev) · Redis" },
  { label: "AI Engines", value: "Google Gemini · Local Ollama" },
]

export default function AboutPage() {
  return (
    <PublicLayout>
      <div className="space-y-16">
        {/* Hero */}
        <section className="max-w-2xl space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            About GoalForge AI
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            People · Plans · Progress — unified in one calm system.
          </h1>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            GoalForge AI is an open-source OKR, goal alignment, and workforce performance
            intelligence platform designed to help teams set clearer priorities, catch risk early,
            and stay in control of their AI data.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/signup">
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </section>

        {/* Adoption strip */}
        <section className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
          <div className="bg-card p-6">
            <p className="font-mono text-2xl font-semibold text-foreground tabular">3.1K+</p>
            <p className="mt-1 text-xs text-muted-foreground">Combined Docker Hub image pulls</p>
          </div>
          <div className="bg-card p-6">
            <p className="font-mono text-2xl font-semibold text-foreground tabular">4</p>
            <p className="mt-1 text-xs text-muted-foreground">Dedicated role workspaces</p>
          </div>
          <div className="bg-card p-6">
            <p className="font-mono text-2xl font-semibold text-foreground tabular">2</p>
            <p className="mt-1 text-xs text-muted-foreground">AI inference modes (Cloud & Local)</p>
          </div>
        </section>

        {/* Pillars */}
        <section className="space-y-6">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            What guides the product
          </h2>
          <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
            {PILLARS.map(({ icon: Icon, title, detail }) => (
              <div key={title} className="bg-card p-6">
                <Icon className="h-4 w-4 text-primary" />
                <h3 className="mt-4 text-sm font-medium text-foreground">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Tech stack */}
        <section className="space-y-5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Architecture stack</h2>
          <div className="surface-card divide-y divide-border overflow-hidden">
            {STACK.map((row) => (
              <div
                key={row.label}
                className="flex flex-col justify-between gap-1 px-5 py-3.5 text-sm sm:flex-row sm:items-center"
              >
                <span className="font-medium text-foreground">{row.label}</span>
                <span className="font-mono text-xs text-muted-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="surface-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-foreground">Have a question or partnership idea?</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Send a message directly through the contact form or browse the source on GitHub.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <a
                href="https://github.com/beastspirit2005/GoalForge_Ai-"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </Button>
            <Button asChild size="sm">
              <Link href="/contact">Get in touch</Link>
            </Button>
          </div>
        </section>
      </div>
    </PublicLayout>
  )
}
