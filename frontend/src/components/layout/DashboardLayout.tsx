"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import Sidebar from "./Sidebar"
import Navbar from "./Navbar"
import ImpersonationBanner from "./ImpersonationBanner"
import { useAuth } from "@/hooks/useAuth"
import { logoutUser } from "@/services/auth.service"
import { isRoleAllowed, roleHome } from "@/lib/mock-auth"
import { X } from "lucide-react"
import { AiBuddyChat } from "../copilot/AiBuddyChat"
import { BrandLoader } from "@/components/loading/BrandLoader"
import { EASE_CRISP, PageTransition } from "@/components/motion/primitives"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { ready, user } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!ready) return

    if (!user) {
      router.replace("/login")
      return
    }

    if (!isRoleAllowed(pathname, user.role)) {
      router.replace(roleHome(user.role))
    }
  }, [pathname, ready, router, user])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false)
      }
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // Session Security: Idle (30m) & Absolute (8h) Timeout
  useEffect(() => {
    if (!ready || !user) return

    let idleTimeout: NodeJS.Timeout
    let absoluteTimeout: NodeJS.Timeout

    const handleTimeout = async () => {
      try {
        await logoutUser()
      } catch {
        // ignore network errors during timeout sign-out
      }
      router.replace("/login")
    }

    const resetIdleTimer = () => {
      clearTimeout(idleTimeout)
      idleTimeout = setTimeout(handleTimeout, 30 * 60 * 1000)
    }

    const checkAbsoluteTimeout = () => {
      const loginTime = sessionStorage.getItem("gf_login_timestamp")
      if (loginTime && Date.now() - parseInt(loginTime, 10) > 8 * 60 * 60 * 1000) {
        handleTimeout()
      } else {
        absoluteTimeout = setTimeout(checkAbsoluteTimeout, 60 * 1000)
      }
    }

    resetIdleTimer()
    checkAbsoluteTimeout()

    const events = ["mousedown", "keydown", "touchstart", "mousemove"]
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer))

    return () => {
      clearTimeout(idleTimeout)
      clearTimeout(absoluteTimeout)
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer))
    }
  }, [ready, user, router])

  if (!ready || !user || !isRoleAllowed(pathname, user.role)) {
    return <BrandLoader label="Verifying session…" />
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />

      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            <motion.div
              initial={{ x: -248 }}
              animate={{ x: 0 }}
              exit={{ x: -248 }}
              transition={{ duration: 0.22, ease: EASE_CRISP }}
              className="fixed inset-y-0 left-0 flex w-60 bg-sidebar shadow-xl"
            >
              <Sidebar isMobile onClose={() => setIsMobileMenuOpen(false)} />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="absolute -right-11 top-3 grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-foreground shadow-sm"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <ImpersonationBanner />
        <Navbar
          user={{
            name: user.name,
            role: ("role" in user ? user.role : "employee") as
              | "employee"
              | "manager"
              | "admin"
              | "super_admin",
            avatar:
              "avatar" in user && typeof (user as any).avatar === "string"
                ? (user as any).avatar
                : undefined,
            profile_picture_url:
              "profile_picture_url" in user && user.profile_picture_url
                ? user.profile_picture_url
                : undefined,
          }}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
        <AiBuddyChat />
      </div>
    </div>
  )
}
