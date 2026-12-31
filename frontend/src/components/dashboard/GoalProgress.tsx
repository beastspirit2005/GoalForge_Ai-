import GoalStatusBadge from "@/components/goals/GoalStatusBadge"
import type { Goal } from "@/lib/demo-data"

type Props = {
  goal: Goal
}

const riskBarColors: Record<string, string> = {
  Low: "bg-emerald-500",
  Medium: "bg-amber-500",
  High: "bg-rose-500",
}

export default function GoalProgress({ goal }: Props) {
  const barColor = riskBarColors[goal.risk] || "bg-primary"

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4 transition-colors hover:bg-accent/40">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{goal.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {goal.owner} · {goal.department} · Due {goal.deadline}
          </p>
        </div>
        <GoalStatusBadge status={goal.status} />
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-1.5 rounded-full ${barColor}`}
          style={{ width: `${goal.progress}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{goal.target}</span>
        <span className="font-mono font-semibold text-foreground tabular">{goal.progress}%</span>
      </div>
    </div>
  )
}
