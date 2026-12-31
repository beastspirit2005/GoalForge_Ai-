"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, ClipboardCheck, ListTodo, ShieldAlert, Users } from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import StatsCard from "@/components/dashboard/StatsCard"
import CompletionChart from "@/components/analytics/CompletionChart"
import ApprovalTable from "@/components/approvals/ApprovalTable"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { getTeamMembers } from "@/services/enterprise.service"
import { StaggerItem, StaggerList } from "@/components/motion/primitives"

type TeamGoal = {
  id: number
  title: string
  status: string
  progress: number
  risk?: string | null
}

export default function ManagerDashboardPage() {
  const [teamGoals, setTeamGoals] = useState<TeamGoal[]>([])
  const [memberCount, setMemberCount] = useState(0)

  useEffect(() => {
    apiFetch<TeamGoal[]>("/manager/team")
      .then((data) => {
        if (Array.isArray(data)) setTeamGoals(data)
      })
      .catch(() => setTeamGoals([]))

    getTeamMembers()
      .then((members) => {
        if (Array.isArray(members)) setMemberCount(members.length)
      })
      .catch(() => setMemberCount(0))
  }, [])

  const pendingCount = teamGoals.filter((g) => g.status === "pending").length
  const riskCount = teamGoals.filter(
    (g) => (g.risk || "").toLowerCase() === "high" || (g.risk || "").toLowerCase() === "medium"
  ).length
  const avgProgress =
    teamGoals.length > 0
      ? Math.round(teamGoals.reduce((acc, g) => acc + (g.progress || 0), 0) / teamGoals.length)
      : 0

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Manager console"
          title="Team overview"
          description="Monitor active goals, clear pending approvals, and unblock at-risk work."
          actions={
            <>
              <Button asChild variant="outline" size="sm" className="h-9">
                <Link href="/manager/approvals">Approvals</Link>
              </Button>
              <Button asChild size="sm" className="h-9 gap-1.5">
                <Link href="/manager/tasks">
                  Manage tasks
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          }
        />

        <StaggerList className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <StatsCard
              label="Team members"
              value={String(memberCount)}
              change="Active reports"
              trend="neutral"
              icon={Users}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Average progress"
              value={`${avgProgress}%`}
              change={avgProgress >= 60 ? "On pace" : "Below target"}
              trend={avgProgress >= 60 ? "up" : "neutral"}
              icon={ListTodo}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Pending approvals"
              value={String(pendingCount)}
              change={pendingCount > 0 ? "Awaiting review" : "Queue clear"}
              trend={pendingCount > 0 ? "down" : "up"}
              icon={ClipboardCheck}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Goals at risk"
              value={String(riskCount)}
              change={riskCount > 0 ? "Needs check-in" : "No risks flagged"}
              trend={riskCount > 0 ? "down" : "up"}
              icon={ShieldAlert}
            />
          </StaggerItem>
        </StaggerList>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="surface-card p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-medium text-foreground">Approval queue</h2>
              <Link
                href="/manager/approvals"
                className="text-xs font-medium text-primary hover:underline"
              >
                Open full queue
              </Link>
            </div>
            <ApprovalTable />
          </section>

          <section className="surface-card p-5 lg:col-span-5">
            <h2 className="mb-4 text-sm font-medium text-foreground">Department progress</h2>
            <CompletionChart />
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
