"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/useAuth"
import BrandLogo from "@/components/layout/BrandLogo"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { EASE_CRISP, SharedTabIndicator } from "@/components/motion/primitives"

export default function LoginPage() {
  const router = useRouter()
  const { loginWithApi, requestOtpCode, loginWithOtp } = useAuth()

  const [authMode, setAuthMode] = useState<"PASSWORD" | "OTP_EMAIL" | "OTP_CODE">("PASSWORD")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [otpEmail, setOtpEmail] = useState("")
  const [otpCode, setOtpCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")

  const handleApiLogin = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!email || !password) return
    setLoading(true)
    setError("")
    try {
      const path = await loginWithApi(email, password)
      router.push(path)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign-in failed. Please check your email and password."
      )
    } finally {
      setLoading(false)
    }
  }

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!otpEmail) return
    setLoading(true)
    setError("")
    setSuccessMsg("")
    try {
      const res = await requestOtpCode(otpEmail)
      setSuccessMsg(res?.message || "One-time code sent. Check your inbox.")
      setAuthMode("OTP_CODE")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (otpCode.length < 6) return
    setLoading(true)
    setError("")
    try {
      const path = await loginWithOtp(otpEmail, otpCode)
      router.push(path)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "OTP verification failed.")
    } finally {
      setLoading(false)
    }
  }

  const isOtpTab = authMode === "OTP_EMAIL" || authMode === "OTP_CODE"

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Left auth column */}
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
          className="mx-auto w-full max-w-sm py-10"
        >
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Sign in to GoalForge
            </h1>
            <p className="text-sm text-muted-foreground">
              Continue to your goals, team reviews, and AI workspace.
            </p>
          </div>

          {/* Shared-element auth mode switch */}
          <div className="mt-6 grid grid-cols-2 rounded-lg border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("PASSWORD")
                setError("")
              }}
              className="relative rounded-md py-1.5 text-xs font-medium transition-colors"
            >
              {!isOtpTab && (
                <SharedTabIndicator
                  layoutId="login-mode-pill"
                  className="absolute inset-0 rounded-md border border-border bg-card shadow-xs"
                />
              )}
              <span className={!isOtpTab ? "relative z-10 text-foreground" : "relative z-10 text-muted-foreground"}>
                Password
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("OTP_EMAIL")
                setError("")
              }}
              className="relative rounded-md py-1.5 text-xs font-medium transition-colors"
            >
              {isOtpTab && (
                <SharedTabIndicator
                  layoutId="login-mode-pill"
                  className="absolute inset-0 rounded-md border border-border bg-card shadow-xs"
                />
              )}
              <span className={isOtpTab ? "relative z-10 text-foreground" : "relative z-10 text-muted-foreground"}>
                Email OTP
              </span>
            </button>
          </div>

          <div className="mt-6">
            {authMode === "PASSWORD" && (
              <form onSubmit={handleApiLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="text-xs font-medium text-foreground">
                    Email address
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className="h-10 text-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="login-password" className="text-xs font-medium text-foreground">
                    Password
                  </label>
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    className="h-10 text-sm"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                {error && (
                  <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-10 w-full text-sm font-medium"
                  disabled={loading || !email || !password}
                >
                  {loading ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            )}

            {authMode === "OTP_EMAIL" && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Enter your registered email address to receive a 6-digit one-time sign-in code.
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="otp-email" className="text-xs font-medium text-foreground">
                    Email address
                  </label>
                  <Input
                    id="otp-email"
                    type="email"
                    className="h-10 text-sm"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </div>
                {error && (
                  <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-10 w-full text-sm font-medium"
                  disabled={loading || !otpEmail}
                >
                  {loading ? "Sending code…" : "Send one-time code"}
                </Button>
              </form>
            )}

            {authMode === "OTP_CODE" && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {successMsg && (
                  <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {successMsg}
                  </p>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="otp-code" className="text-xs font-medium text-foreground">
                    6-digit code
                  </label>
                  <Input
                    id="otp-code"
                    className="h-11 text-center font-mono text-lg tracking-[0.4em]"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>
                {error && (
                  <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-10 w-full text-sm font-medium"
                  disabled={loading || otpCode.length < 6}
                >
                  {loading ? "Verifying…" : "Verify & sign in"}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("OTP_EMAIL")
                    setOtpCode("")
                    setError("")
                    setSuccessMsg("")
                  }}
                  className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Send a new code
                </button>
              </form>
            )}
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
              Create account
            </Link>
          </p>
        </motion.div>

        <p className="text-[11px] text-muted-foreground">
          Secured with httpOnly cookies, RBAC, and HMAC audit trails.
        </p>
      </div>

      {/* Right editorial panel */}
      <div className="hidden flex-col justify-between border-l border-border bg-muted/40 p-10 lg:flex">
        <div className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          People · Plans · Progress
        </div>

        <div className="mx-auto w-full max-w-md space-y-6">
          <div className="surface-card space-y-4 p-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono">Q4 Execution Snapshot</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">On Track</span>
            </div>
            <p className="text-base font-medium leading-snug text-foreground">
              Keep every department target connected to weekly milestones, clear owners, and early risk signals.
            </p>
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
              <div>
                <p className="font-mono text-lg font-semibold text-foreground tabular">4</p>
                <p className="text-[11px] text-muted-foreground">Role workspaces</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-foreground tabular">2</p>
                <p className="text-[11px] text-muted-foreground">AI engines</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-foreground tabular">3.1K+</p>
                <p className="text-[11px] text-muted-foreground">Docker pulls</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Run cloud Gemini or private local Ollama from the same interface.
        </p>
      </div>
    </div>
  )
}
