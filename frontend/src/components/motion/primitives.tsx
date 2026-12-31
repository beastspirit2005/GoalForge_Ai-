"use client"

import { motion, AnimatePresence } from "motion/react"
import { cn } from "@/lib/utils"

export const EASE_CRISP = [0.22, 1, 0.36, 1] as const
export const SPRING_SNAPPY = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const
export const DURATION_FAST = 0.16
export const DURATION_BASE = 0.24

/** Subtle page mount entrance (GPU-composited transform + opacity only). */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION_BASE, ease: EASE_CRISP }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Stagger container for KPI strips and compact card grids. */
export function StaggerList({
  children,
  className,
  stagger = 0.035,
}: {
  children: React.ReactNode
  className?: string
  stagger?: number
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: stagger },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Child item paired with StaggerList. */
export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: DURATION_BASE, ease: EASE_CRISP },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Crisp scroll reveal for marketing/landing sections. */
export function RevealOnScroll({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.36, delay, ease: EASE_CRISP }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Smooth collapsible panel for sidebar accordions, onboarding, and trees. */
export function ExpandablePanel({
  open,
  children,
  className,
}: {
  open: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: EASE_CRISP }}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Shared-element sliding pill/underline indicator. */
export function SharedTabIndicator({
  layoutId,
  className,
}: {
  layoutId: string
  className?: string
}) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={SPRING_SNAPPY}
      className={className}
    />
  )
}

/** GPU-composited progress bar fill (animates scaleX, never layout width). */
export function AnimatedProgressBar({
  value,
  className,
  barClassName,
}: {
  value: number
  className?: string
  barClassName?: string
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.55, ease: EASE_CRISP }}
        style={{ transformOrigin: "left center" }}
        className={cn("h-full w-full rounded-full bg-primary", barClassName)}
      />
    </div>
  )
}

/** Clean modal overlay + subtle scale entrance. */
export function ModalSurface({
  open,
  onClose,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION_FAST }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.18, ease: EASE_CRISP }}
            onClick={(e) => e.stopPropagation()}
            className={cn("surface-elevated w-full max-w-lg", className)}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
