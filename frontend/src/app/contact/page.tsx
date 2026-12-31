"use client"

import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { CheckCircle2, HelpCircle, Mail, ShieldAlert, Send } from "lucide-react"
import { PublicLayout } from "@/components/layout/PublicLayout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiFetch } from "@/lib/api"

type Topic = "general" | "support" | "bug" | "enterprise" | "security"

const VALID_TOPICS: Topic[] = ["general", "support", "bug", "enterprise", "security"]

function ContactFormInner() {
  const searchParams = useSearchParams()
  const rawTopic = (searchParams.get("topic") || "general").toLowerCase() as Topic
  const initialTopic: Topic = VALID_TOPICS.includes(rawTopic) ? rawTopic : "general"

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [topic, setTopic] = useState<Topic>(initialTopic)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("") // hidden honeypot
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [submittedMsg, setSubmittedMsg] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError("")
    try {
      const res = await apiFetch<{ message: string }>("/contact", {
        method: "POST",
        body: { name, email, topic, subject, message, website },
      })
      setSubmittedMsg(res?.message || "Thanks! Your message has been sent.")
      setName("")
      setEmail("")
      setSubject("")
      setMessage("")
      setWebsite("")
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send message right now. Please try again later."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Left form */}
      <div className="lg:col-span-7">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Contact
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Get in touch
          </h1>
          <p className="text-sm text-muted-foreground">
            Questions about self-hosting, bug reports, security disclosures, or collaborations go
            straight to our main inbox.
          </p>
        </div>

        <div className="surface-card mt-8 p-6">
          {submittedMsg ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-4 text-base font-semibold text-foreground">Message sent</h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {submittedMsg}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-6"
                onClick={() => setSubmittedMsg("")}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Honeypot anti-spam trap (hidden from real users) */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="text-xs font-medium text-foreground">
                    Your name
                  </label>
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priya Nair"
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="text-xs font-medium text-foreground">
                    Email address
                  </label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="contact-topic" className="text-xs font-medium text-foreground">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as Topic)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  >
                    <option value="general">General inquiry</option>
                    <option value="support">Technical support</option>
                    <option value="bug">Bug report</option>
                    <option value="enterprise">Enterprise / partnership</option>
                    <option value="security">Security disclosure</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-subject" className="text-xs font-medium text-foreground">
                    Subject
                  </label>
                  <Input
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary"
                    minLength={3}
                    maxLength={140}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="text-xs font-medium text-foreground">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details so we can reply helpfully…"
                  minLength={10}
                  maxLength={4000}
                  required
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {error && (
                <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full gap-1.5 sm:w-auto" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Sending…" : "Send message"}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Right helpful info */}
      <aside className="space-y-4 lg:col-span-5 lg:pt-20">
        <div className="surface-card space-y-2 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Mail className="h-4 w-4 text-primary" />
            Direct inbox forwarding
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Submissions are forwarded directly via SMTP with your email set as{" "}
            <span className="font-mono text-foreground">Reply-To</span>. Typical reply time is
            within 24–48 hours.
          </p>
        </div>

        <div className="surface-card space-y-2 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <HelpCircle className="h-4 w-4 text-muted-foreground" />
            Looking for quick answers?
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Check the searchable FAQ for Docker Compose setup, Ollama CORS, SMTP, and role login
            tips before opening a ticket.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-1">
            <Link href="/support">Browse Support & FAQ</Link>
          </Button>
        </div>

        <div className="surface-card space-y-2 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Security issues
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Please select <strong>Security disclosure</strong> in the topic menu rather than
            posting sensitive findings in public GitHub issues.
          </p>
        </div>
      </aside>
    </div>
  )
}

export default function ContactPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="skeleton h-96 w-full" />}>
        <ContactFormInner />
      </Suspense>
    </PublicLayout>
  )
}
