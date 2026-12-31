"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, Plus, Target, TrendingUp, AlertCircle, Layers, X } from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import StatsCard from "@/components/dashboard/StatsCard"
import { SmartPriorities } from "@/components/dashboard/SmartPriorities"
import { EmptyState } from "@/components/ui/EmptyState"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { apiFetch } from "@/lib/api"
import {
  AnimatedProgressBar,
  ExpandablePanel,
  StaggerItem,
  StaggerList,
} from "@/components/motion/primitives"

type ApiGoal = {
  id: number
  title: string
  status: string
  progress: number
  risk?: string | null
  deadline?: string | null
}

const ONBOARDING_STEPS = [
  { title: "Draft your first quarterly goal", href: "/employee/goals/create" },
  { title: "Upload resume to build your skill graph", href: "/employee/skill-profile" },
  { title: "Submit your first weekly check-in", href: "/employee/checkins" },
]

export default function EmployeeDashboardPage() {
  const { user } = useAuth()
  const displayName = user?.name?.split(" ")[0] || "there"

  const [greeting, setGreeting] = useState("Welcome back")
  const [goals, setGoals] = useState<ApiGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting("Good morning")
    else if (hour < 17) setGreeting("Good afternoon")
    else setGreeting("Good evening")

    const dismissed = localStorage.getItem("gf_onboarding_dismissed")
    if (!dismissed) setShowOnboarding(true)

    let active = true
    apiFetch<ApiGoal[]>("/goals/me")
      .then((data) => {
        if (active && Array.isArray(data)) setGoals(data)
      })
      .catch(() => {
        if (active) setGoals([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const dismissOnboarding = () => {
    localStorage.setItem("gf_onboarding_dismissed", "true")
    setShowOnboarding(false)
  }

  const avgProgress =
    goals.length > 0
      ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length)
      : 0
  const atRiskCount = goals.filter(
    (g) => (g.risk || "").toLowerCase() === "high" || (g.risk || "").toLowerCase() === "medium"
  ).length
  const completedCount = goals.filter((g) => g.progress >= 100 || g.status === "completed").length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Employee workspace"
          title={`${greeting}, ${displayName}`}
          description="Track active goals, close weekly milestones, and spot risks early."
          actions={
            <Button asChild size="sm" className="h-9 gap-1.5">
              <Link href="/employee/goals/create">
                <Plus className="h-4 w-4" />
                New goal
              </Link>
            </Button>
          }
        />

        {/* Collapsible Getting Started Strip */}
        <ExpandablePanel open={showOnboarding}>
          <div className="surface-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Getting started</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Three quick steps to calibrate your goals and AI recommendations.
                </p>
              </div>
              <button
                type="button"
                onClick={dismissOnboarding}
                aria-label="Dismiss getting started"
                className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {ONBOARDING_STEPS.map((step, i) => (
                <Link
                  key={step.href}
                  href={step.href}
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <span className="flex items-center gap-2 truncate">
                    <span className="font-mono text-[11px] text-muted-foreground tabular">
                      0{i + 1}
                    </span>
                    <span className="truncate">{step.title}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </div>
        </ExpandablePanel>

        {/* KPI Strip */}
        <StaggerList className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <StatsCard
              label="Active goals"
              value={String(goals.length)}
              change={goals.length > 0 ? "Synced from workspace" : "No goals yet"}
              trend="neutral"
              icon={Target}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Average progress"
              value={`${avgProgress}%`}
              change={avgProgress >= 60 ? "Healthy momentum" : "Needs attention"}
              trend={avgProgress >= 60 ? "up" : "neutral"}
              icon={TrendingUp}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Completed"
              value={String(completedCount)}
              change="100% milestone rollup"
              trend={completedCount > 0 ? "up" : "neutral"}
              icon={CheckCircle2}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Flagged at risk"
              value={String(atRiskCount)}
              change={atRiskCount > 0 ? "Review deadlines" : "All on track"}
              trend={atRiskCount > 0 ? "down" : "up"}
              icon={AlertCircle}
            />
          </StaggerItem>
        </StaggerList>

        {/* Main 2-column workspace */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="surface-card p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-medium text-foreground">Your goals</h2>
              <Link
                href="/employee/goals"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton h-16 w-full" />
                ))}
              </div>
            ) : goals.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No goals drafted yet"
                description="Create your first goal to generate structured milestones and start tracking progress."
                action={
                  <Button asChild size="sm">
                    <Link href="/employee/goals/create">Create goal</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {goals.slice(0, 6).map((goal) => {
                  const riskLower = (goal.risk || "low").toLowerCase()
                  const barColor =
                    riskLower === "high"
                      ? "bg-rose-500"
                      : riskLower === "medium"
                        ? "bg-amber-500"
                        : "bg-primary"
                  return (
                    <Link
                      key={goal.id}
                      href="/employee/goals"
                      className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-muted/30 px-2 -mx-2 rounded-md"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="truncate text-sm font-medium text-foreground">
                          {goal.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                            {goal.status.replace(/_/g, " ")}
                          </span>
                          <span className="w-10 text-right font-mono text-xs font-medium text-foreground tabular">
                            {Math.round(goal.progress || 0)}%
                          </span>
                        </div>
                      </div>
                      <AnimatedProgressBar
                        value={goal.progress || 0}
                        barClassName={barColor}
                      />
                    </Link>
                  )
                })}
              </div>
            )}
          </section>

          <aside className="lg:col-span-4">
            <div className="surface-card p-5">
              <SmartPriorities />
            </div>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  )
}
