"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { BarChart3, BriefcaseBusiness, CheckCircle2, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiFetch } from "@/lib/api"
import BrandLogo from "@/components/layout/BrandLogo"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { EASE_CRISP } from "@/components/motion/primitives"
import { cn } from "@/lib/utils"

const ROLES = [
  {
    key: "employee",
    label: "Employee",
    desc: "Goals, milestones & check-ins",
    icon: UserRound,
  },
  {
    key: "manager",
    label: "Manager",
    desc: "Teams, approvals & risks",
    icon: BriefcaseBusiness,
  },
  {
    key: "admin",
    label: "Admin",
    desc: "Cycles, analytics & governance",
    icon: BarChart3,
  },
]

export default function SignupPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("employee")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSignup = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!name || !email || !password) return
    setLoading(true)
    setError("")
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: { name, email, password, role },
      })
      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign-up failed.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="transition-opacity hover:opacity-85">
            <BrandLogo size="sm" hideSubtitle />
          </Link>
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_CRISP }}
          className="mx-auto w-full max-w-md py-10"
        >
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Create your account
            </h1>
            <p className="text-sm text-muted-foreground">
              Join your team&apos;s GoalForge AI workspace.
            </p>
          </div>

          {success ? (
            <div className="surface-card mt-8 flex flex-col items-center p-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-4 text-base font-semibold text-foreground">
                Registration submitted
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Your account is pending administrator approval. You&apos;ll receive an email once
                it&apos;s ready.
              </p>
              <Button asChild size="sm" className="mt-6">
                <Link href="/login">Return to sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="signup-name" className="text-xs font-medium text-foreground">
                  Full name
                </label>
                <Input
                  id="signup-name"
                  className="h-10 text-sm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Mehta"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-email" className="text-xs font-medium text-foreground">
                  Work email
                </label>
                <Input
                  id="signup-email"
                  type="email"
                  className="h-10 text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-password" className="text-xs font-medium text-foreground">
                  Password
                </label>
                <Input
                  id="signup-password"
                  type="password"
                  className="h-10 text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-foreground">Select role</p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {ROLES.map((r) => {
                    const Icon = r.icon
                    const selected = role === r.key
                    return (
                      <button
                        type="button"
                        key={r.key}
                        onClick={() => setRole(r.key)}
                        className={cn(
                          "flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors",
                          selected
                            ? "border-primary bg-accent/70"
                            : "border-border bg-card hover:bg-accent/40"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4",
                            selected ? "text-primary" : "text-muted-foreground"
                          )}
                        />
                        <span className="text-xs font-medium text-foreground">{r.label}</span>
                        <span className="text-[10px] leading-snug text-muted-foreground">
                          {r.desc}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {error && (
                <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                className="h-10 w-full text-sm font-medium"
                disabled={loading || !name || !email || !password}
              >
                {loading ? "Creating account…" : "Create account"}
              </Button>

              <p className="pt-1 text-center text-xs text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="font-medium text-foreground hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </motion.div>

        <p className="text-[11px] text-muted-foreground">
          By signing up you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <div className="hidden flex-col justify-between border-l border-border bg-muted/40 p-10 lg:flex">
        <div className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          People · Plans · Progress
        </div>
        <div className="mx-auto w-full max-w-md space-y-4">
          <div className="surface-card space-y-3 p-6">
            <p className="text-xs font-medium text-muted-foreground">New account workflow</p>
            <ol className="space-y-2.5 text-sm text-foreground">
              <li className="flex gap-3">
                <span className="font-mono text-xs text-muted-foreground tabular">01</span>
                <span>Submit your name, email, and preferred workspace role.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-muted-foreground tabular">02</span>
                <span>Your organization administrator verifies and approves access.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs text-muted-foreground tabular">03</span>
                <span>Start drafting goals with Gemini or local Ollama immediately.</span>
              </li>
            </ol>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Need help? Visit{" "}
          <Link href="/support" className="underline underline-offset-2 hover:text-foreground">
            Support & FAQ
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
