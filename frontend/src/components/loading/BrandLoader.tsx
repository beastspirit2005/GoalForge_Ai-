"use client"

import { motion } from "motion/react"
import { EASE_CRISP } from "@/components/motion/primitives"
import { cn } from "@/lib/utils"

type BrandLoaderProps = {
  label?: string
  fullScreen?: boolean
  className?: string
}

/**
 * Architectural GoalForge AI boot / session verification screen.
 * Draws the geometric "G" mark + ascending progress bars cleanly with zero neon glow.
 */
export function BrandLoader({
  label = "Loading workspace…",
  fullScreen = true,
  className,
}: BrandLoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center bg-background text-foreground",
        fullScreen ? "min-h-screen w-full" : "py-20 w-full",
        className
      )}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="flex flex-col items-center gap-5">
        {/* Minimalist geometric GoalForge mark draw */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: EASE_CRISP }}
          className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-card shadow-xs"
        >
          <svg
            viewBox="0 0 36 36"
            className="h-7 w-7 text-foreground"
            fill="none"
            aria-hidden="true"
          >
            {/* Outer arc forming the "G" */}
            <motion.path
              d="M27.5 11.2A12 12 0 1 0 30 18h-9"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.75, ease: EASE_CRISP }}
            />
            {/* Three ascending progress bars */}
            <motion.path
              d="M12.5 23v-3.5"
              stroke="var(--primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.35, delay: 0.28, ease: EASE_CRISP }}
            />
            <motion.path
              d="M17.5 23v-6.5"
              stroke="var(--primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.35, delay: 0.4, ease: EASE_CRISP }}
            />
            <motion.path
              d="M22.5 23v-9.5"
              stroke="var(--primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.35, delay: 0.52, ease: EASE_CRISP }}
            />
          </svg>
        </motion.div>

        {/* Wordmark + hairline indeterminate bar */}
        <div className="flex flex-col items-center gap-2.5">
          <p className="font-brand text-sm font-semibold tracking-tight text-foreground">
            GoalForge <span className="text-primary">AI</span>
          </p>
          <div className="relative h-[2px] w-36 overflow-hidden rounded-full bg-border">
            <div className="progress-indeterminate-bar absolute inset-y-0 left-0 w-1/2 rounded-full bg-primary" />
          </div>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  )
}
