"use client"

import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

type StatsCardProps = {
  label: string
  value: string
  change?: string
  trend?: "up" | "down" | "neutral"
  icon: React.ElementType
  tone?: string
}

/**
 * Clean, flat KPI tile inspired by Stripe & Linear:
 * instant tabular-nums readability, muted label, subtle semantic delta.
 */
export default function StatsCard({
  label,
  value,
  change,
  trend,
  icon: Icon,
  tone,
}: StatsCardProps) {
  const inferredTrend: "up" | "down" | "neutral" =
    trend ||
    (change?.includes("-") || tone?.includes("rose") || tone?.includes("amber")
      ? "down"
      : change?.includes("+") || tone?.includes("emerald")
        ? "up"
        : "neutral")

  const deltaColor =
    inferredTrend === "up"
      ? "text-emerald-600 dark:text-emerald-400"
      : inferredTrend === "down"
        ? "text-rose-600 dark:text-rose-400"
        : "text-muted-foreground"

  return (
    <div className="surface-card flex flex-col justify-between gap-3 p-5 transition-colors hover:border-foreground/15">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground/70" />
      </div>

      <div className="space-y-1">
        <p className="text-2xl font-semibold tracking-tight text-foreground tabular">
          {value}
        </p>
        {change ? (
          <p className={cn("inline-flex items-center gap-1 text-xs font-medium", deltaColor)}>
            {inferredTrend === "up" && <ArrowUpRight className="h-3.5 w-3.5" />}
            {inferredTrend === "down" && <ArrowDownRight className="h-3.5 w-3.5" />}
            <span>{change}</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">&nbsp;</p>
        )}
      </div>
    </div>
  )
}
