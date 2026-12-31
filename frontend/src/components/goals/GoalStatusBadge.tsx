import { Badge } from "@/components/ui/badge"
import type { GoalRisk, GoalStatus } from "@/lib/demo-data"

type Props = {
  status?: GoalStatus
  risk?: GoalRisk
}

const normalizeStatus = (s: string): GoalStatus => {
  const map: Record<string, GoalStatus> = {
    draft: "Needs Review",
    pending: "Pending Approval",
    approved: "Approved",
    rejected: "Rejected",
    locked: "On Track",
    completed: "Completed",
    "on hold": "At Risk",
    escalated: "Escalated",
  }
  return map[s.toLowerCase()] || (s as GoalStatus)
}

const statusClass: Record<GoalStatus, string> = {
  "On Track": "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  "Needs Review": "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  "At Risk": "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Completed: "border-border bg-muted text-muted-foreground",
  "Pending Approval": "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  "Approved after Editing": "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Rejected: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Escalated: "border-pink-500/30 bg-pink-500/10 text-pink-700 dark:text-pink-400",
}

const riskClass: Record<GoalRisk, string> = {
  Low: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Medium: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  High: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
}

const statusDot: Record<GoalStatus, string> = {
  "On Track": "bg-emerald-500",
  "Needs Review": "bg-amber-500",
  "At Risk": "bg-rose-500",
  Completed: "bg-muted-foreground",
  "Pending Approval": "bg-amber-500",
  Approved: "bg-emerald-500",
  "Approved after Editing": "bg-sky-500",
  Rejected: "bg-rose-500",
  Escalated: "bg-pink-500",
}

export default function GoalStatusBadge({ status, risk }: Props) {
  const normalizedStatus = status ? normalizeStatus(status) : undefined
  const label = normalizedStatus ?? `${risk} Risk`
  const className = normalizedStatus ? statusClass[normalizedStatus] : riskClass[risk ?? "Low"]
  const dot = normalizedStatus ? statusDot[normalizedStatus] : null

  return (
    <Badge className={`gap-1.5 border text-[11px] font-medium ${className}`} variant="outline">
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      {label}
    </Badge>
  )
}
