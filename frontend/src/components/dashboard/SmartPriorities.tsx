"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Clock, Sparkles } from "lucide-react"
import { apiFetch } from "@/lib/api"
import { Goal } from "@/types/goal"
import { Badge } from "@/components/ui/badge"
import { demoGoals } from "@/lib/demo-data"
import { cn } from "@/lib/utils"

export function SmartPriorities() {
  const [priorities, setPriorities] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [isFallback, setIsFallback] = useState(false)

  useEffect(() => {
    let active = true
    async function fetchPriorities() {
      try {
        const res = await apiFetch<Goal[]>("/goals/prioritized")
        if (!active) return
        if (Array.isArray(res) && res.length > 0) {
          setPriorities(res.slice(0, 3))
          setIsFallback(false)
        } else {
          setPriorities([])
        }
      } catch {
        if (!active) return
        setPriorities(demoGoals.slice(0, 3) as unknown as Goal[])
        setIsFallback(true)
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchPriorities()
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-3 w-48" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-16 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (priorities.length === 0) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md border border-border bg-primary/10">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="text-sm font-medium text-foreground">Smart Priorities</h3>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Add goals with deadlines to receive ranked execution priorities.
        </p>
      </div>
    )
  }

  const rankStyles = [
    "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
    "bg-muted text-foreground border-border",
    "bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300",
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md border border-border bg-primary/10">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">Smart Priorities</h3>
          {isFallback && (
            <Badge
              variant="outline"
              className="ml-auto border-amber-500/30 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
            >
              Sample
            </Badge>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          AI ranks your goals by deadline urgency, risk level, and strategic impact.
        </p>
      </div>

      <div className="space-y-2.5">
        {priorities.map((goal, i) => (
          <div
            key={goal.id}
            className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3 transition-colors hover:bg-accent/50"
          >
            <div
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold tabular",
                rankStyles[i] || rankStyles[2]
              )}
            >
              {i + 1}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="line-clamp-1 text-[13px] font-medium text-foreground">
                {goal.title}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {goal.deadline && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    Due {goal.deadline}
                  </span>
                )}
                {(goal.risk || "").toLowerCase() === "high" && (
                  <span className="flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-3 w-3" />
                    High Risk
                  </span>
                )}
                <Badge
                  variant="outline"
                  className="ml-auto border-border bg-card font-mono text-[10px] font-medium text-foreground tabular"
                >
                  {Math.round(goal.progress || 0)}%
                </Badge>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
