"use client"

import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

type AiThinkingStateProps = {
  stages?: string[]
  providerLabel?: string
  className?: string
}

const DEFAULT_STAGES = [
  "Reading goal context",
  "Generating structured plan",
  "Checking alignment & risk",
]

/**
 * Calm inline progress state for Gemini / Ollama async operations.
 * Replaces generic spinning icons with staged progress + honest elapsed timer.
 */
export function AiThinkingState({
  stages = DEFAULT_STAGES,
  providerLabel = "AI engine",
  className,
}: AiThinkingStateProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)

  useEffect(() => {
    const start = Date.now()
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - start)
    }, 100)

    const stageTimer = window.setInterval(() => {
      setActiveIndex((prev) => (prev < stages.length - 1 ? prev + 1 : prev))
    }, 1600)

    return () => {
      window.clearInterval(timer)
      window.clearInterval(stageTimer)
    }
  }, [stages.length])

  return (
    <div
      className={cn("surface-card space-y-3 p-4", className)}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{providerLabel} working</span>
        <span className="font-mono text-muted-foreground tabular">
          {(elapsedMs / 1000).toFixed(1)}s
        </span>
      </div>

      <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-border">
        <div className="progress-indeterminate-bar absolute inset-y-0 left-0 w-1/2 rounded-full bg-primary" />
      </div>

      <ul className="space-y-1.5 pt-1">
        {stages.map((stage, idx) => {
          const done = idx < activeIndex
          const current = idx === activeIndex
          return (
            <li
              key={stage}
              className={cn(
                "flex items-center gap-2 text-xs transition-colors",
                done
                  ? "text-muted-foreground"
                  : current
                    ? "font-medium text-foreground"
                    : "text-muted-foreground/50"
              )}
            >
              <span
                className={cn(
                  "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                  done
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : current
                      ? "border-primary bg-primary/10"
                      : "border-border"
                )}
              >
                {done ? (
                  <Check className="h-2.5 w-2.5" />
                ) : current ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                ) : null}
              </span>
              {stage}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
