"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { EASE_CRISP } from "@/components/motion/primitives"

/** Crisp 2px top-edge route transition hairline (Linear / Vercel style). */
export function RouteProgressBar() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(true)
    const timer = window.setTimeout(() => setVisible(false), 380)
    return () => window.clearTimeout(timer)
  }, [pathname])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={pathname}
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: EASE_CRISP }}
          style={{ transformOrigin: "left center" }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px] bg-primary"
          aria-hidden="true"
        />
      )}
    </AnimatePresence>
  )
}
