"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ChevronDown, Search, MessageSquare, ExternalLink } from "lucide-react"
import { PublicLayout } from "@/components/layout/PublicLayout"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ExpandablePanel } from "@/components/motion/primitives"
import { cn } from "@/lib/utils"

type FaqItem = {
  category: string
  q: string
  a: string
}

const FAQS: FaqItem[] = [
  {
    category: "Docker & Self-Hosting",
    q: "How do I run GoalForge AI locally with Docker?",
    a: "Clone the repository and run `docker compose pull && docker compose up -d` (or `docker compose up --build -d` to build locally). The frontend serves on http://localhost:3000 and the API on http://localhost:8000.",
  },
  {
    category: "Docker & Self-Hosting",
    q: "Why does PostgreSQL map to port 5433 on the host?",
    a: "Mapping container port 5432 to host port 5433 prevents conflicts if you already have a local PostgreSQL service running on your machine.",
  },
  {
    category: "Dual-Engine AI & Ollama",
    q: "How do I enable private local Ollama inference from the browser?",
    a: "Set `OLLAMA_ORIGINS=\"*\"` before launching Ollama so your browser can send local inference requests directly without backend egress. On Windows, run `[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', '*', 'User')` and restart Ollama.",
  },
  {
    category: "Dual-Engine AI & Ollama",
    q: "Can individual team members bring their own Gemini API key?",
    a: "Yes. Users can store a personal Gemini API key from settings. It is saved in an httpOnly cookie (`custom_gemini_key`) and forwarded per request via `X-Gemini-Key` without modifying server defaults.",
  },
  {
    category: "Authentication & SMTP",
    q: "Why am I seeing 403 Forbidden after resetting or syncing the database?",
    a: "Your browser may hold a session cookie pointing to an older User ID after a database clone or reset. Sign out and sign back in so a fresh JWT cookie is issued with your current user ID and role.",
  },
  {
    category: "Authentication & SMTP",
    q: "How do I configure email OTP and contact form forwarding?",
    a: "Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, and `CONTACT_EMAIL` in your backend `.env`. For local demos without SMTP, set `DEBUG=True` and `DEMO_MODE=True`.",
  },
  {
    category: "Production Security",
    q: "Why does production refuse to start with SQLite or default keys?",
    a: "When `DEBUG=False`, startup enforces PostgreSQL, explicit `CORS_ORIGINS` (no wildcard `*`), a non-default `SECRET_KEY`, `METRICS_TOKEN`, and disables `DEMO_MODE` to prevent accidental insecure deployments.",
  },
]

export default function SupportPage() {
  const [query, setQuery] = useState("")
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return FAQS
    return FAQS.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    )
  }, [query])

  return (
    <PublicLayout>
      <div className="space-y-12">
        <section className="max-w-2xl space-y-4">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Support & Help Center
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            How can we help?
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Search common answers for Docker deployment, dual-engine AI setup, authentication, and
            production configuration.
          </p>

          <div className="relative max-w-md pt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search FAQs (e.g. Ollama, SMTP, 403)…"
              className="h-10 pl-9 text-sm"
            />
          </div>
        </section>

        <section className="surface-card divide-y divide-border overflow-hidden">
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No answers matched &ldquo;{query}&rdquo;. Try another keyword or contact us directly.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIdx === idx
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-accent/40"
                  >
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        {item.category}
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground">{item.q}</p>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  <ExpandablePanel open={isOpen}>
                    <div className="border-t border-border/60 bg-muted/20 px-5 py-4 text-[13px] leading-relaxed text-muted-foreground">
                      {item.a}
                    </div>
                  </ExpandablePanel>
                </div>
              )
            })
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="surface-card flex flex-col justify-between gap-4 p-6">
            <div>
              <MessageSquare className="h-4 w-4 text-primary" />
              <h2 className="mt-3 text-sm font-semibold text-foreground">Still stuck?</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Send your question directly through the contact form and include your deployment
                mode (Docker, Vercel, or local).
              </p>
            </div>
            <div>
              <Button asChild size="sm">
                <Link href="/contact?topic=support">Contact support</Link>
              </Button>
            </div>
          </div>

          <div className="surface-card flex flex-col justify-between gap-4 p-6">
            <div>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
              <h2 className="mt-3 text-sm font-semibold text-foreground">GitHub Issues</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Report reproducible bugs, browse release notes, or propose improvements directly in
                the public repository.
              </p>
            </div>
            <div>
              <Button asChild variant="outline" size="sm">
                <a
                  href="https://github.com/beastspirit2005/GoalForge_Ai-/issues"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open GitHub Issues
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  )
}
