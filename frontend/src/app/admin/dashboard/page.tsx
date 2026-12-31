"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, ShieldAlert, Target, TrendingUp, Users } from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import StatsCard from "@/components/dashboard/StatsCard"
import CompletionChart from "@/components/analytics/CompletionChart"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { listTargets } from "@/services/enterprise.service"
import { StaggerItem, StaggerList } from "@/components/motion/primitives"

export default function AdminDashboardPage() {
  const [userCount, setUserCount] = useState(0)
  const [targetCount, setTargetCount] = useState(0)
  const [escalationCount, setEscalationCount] = useState(0)
  const [avgTargetProgress, setAvgTargetProgress] = useState(0)

  useEffect(() => {
    apiFetch<unknown[]>("/admin/users")
      .then((data) => {
        if (Array.isArray(data)) setUserCount(data.length)
      })
      .catch(() => setUserCount(0))

    listTargets()
      .then((data) => {
        if (Array.isArray(data)) {
          setTargetCount(data.length)
          if (data.length > 0) {
            const avg =
              data.reduce((acc, t) => acc + (Number(t.progress) || 0), 0) / data.length
            setAvgTargetProgress(Math.round(avg))
          }
        }
      })
      .catch(() => setTargetCount(0))

    apiFetch<unknown[]>("/escalations")
      .then((data) => {
        if (Array.isArray(data)) setEscalationCount(data.length)
      })
      .catch(() => setEscalationCount(0))
  }, [])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Admin console"
          title="Organization overview"
          description="Monitor company-wide targets, active users, execution health, and escalations."
          actions={
            <>
              <Button asChild variant="outline" size="sm" className="h-9">
                <Link href="/admin/audit-logs">Audit logs</Link>
              </Button>
              <Button asChild size="sm" className="h-9 gap-1.5">
                <Link href="/admin/targets">
                  Manage targets
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          }
        />

        <StaggerList className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <StatsCard
              label="Total users"
              value={String(userCount)}
              change="Across organization"
              trend="neutral"
              icon={Users}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Active targets"
              value={String(targetCount)}
              change="Cascaded to teams"
              trend="neutral"
              icon={Target}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Avg target progress"
              value={`${avgTargetProgress}%`}
              change={avgTargetProgress >= 60 ? "Healthy execution" : "Monitor velocity"}
              trend={avgTargetProgress >= 60 ? "up" : "neutral"}
              icon={TrendingUp}
            />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Open escalations"
              value={String(escalationCount)}
              change={escalationCount > 0 ? "Action required" : "None open"}
              trend={escalationCount > 0 ? "down" : "up"}
              icon={ShieldAlert}
            />
          </StaggerItem>
        </StaggerList>

        <section className="surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-foreground">Department performance</h2>
            <Link
              href="/admin/org-analytics"
              className="text-xs font-medium text-primary hover:underline"
            >
              Detailed analytics
            </Link>
          </div>
          <CompletionChart />
        </section>
      </div>
    </DashboardLayout>
  )
}
