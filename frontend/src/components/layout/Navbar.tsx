"use client"

import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckSquare,
  Compass,
  Menu,
  Search,
  Target,
  Users,
} from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ModalSurface } from "@/components/motion/primitives"
import { apiFetch } from "@/lib/api"
import { cn } from "@/lib/utils"

type NavbarUser = {
  name: string
  role: "employee" | "manager" | "admin" | "super_admin"
  avatar?: string
  profile_picture_url?: string | null
}

type NavbarProps = {
  user: NavbarUser
  onOpenMobileMenu?: () => void
}

type ApiNotification = {
  id: number
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string | null
}

type SearchResultItem = {
  type: "goal" | "task" | "target" | "objective" | "user"
  id: number
  title: string
  subtitle: string
  href: string
}

type ActiveCycle = {
  id: number
  name: string
  status: string
}

type QuickRoute = { label: string; href: string; group: string; roles: string[] }

const QUICK_ROUTES: QuickRoute[] = [
  { label: "Employee Dashboard", href: "/employee/dashboard", group: "Navigation", roles: ["employee", "super_admin"] },
  { label: "My Goals", href: "/employee/goals", group: "Navigation", roles: ["employee", "super_admin"] },
  { label: "New Goal", href: "/employee/goals/create", group: "Actions", roles: ["employee", "super_admin"] },
  { label: "Check-ins", href: "/employee/checkins", group: "Navigation", roles: ["employee", "super_admin"] },
  { label: "Skill Profile", href: "/employee/skill-profile", group: "Navigation", roles: ["employee", "super_admin"] },
  { label: "Manager Overview", href: "/manager/dashboard", group: "Navigation", roles: ["manager", "super_admin"] },
  { label: "Manager Tasks", href: "/manager/tasks", group: "Navigation", roles: ["manager", "super_admin"] },
  { label: "Task Dependencies", href: "/manager/dependencies", group: "Navigation", roles: ["manager", "super_admin"] },
  { label: "Approvals Queue", href: "/manager/approvals", group: "Navigation", roles: ["manager", "super_admin"] },
  { label: "Team Workload", href: "/manager/workload", group: "Navigation", roles: ["manager", "super_admin"] },
  { label: "Admin Overview", href: "/admin/dashboard", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "Goal Cycles", href: "/admin/cycles", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "Strategic Objectives", href: "/admin/objectives", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "Targets", href: "/admin/targets", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "Users Directory", href: "/admin/users", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "Audit Logs", href: "/admin/audit-logs", group: "Navigation", roles: ["admin", "super_admin"] },
  { label: "System Settings", href: "/admin/system-settings", group: "System", roles: ["super_admin"] },
  { label: "Platform Health", href: "/admin/platform-health", group: "System", roles: ["super_admin"] },
  { label: "Account Settings", href: "/settings", group: "Account", roles: ["employee", "manager", "admin", "super_admin"] },
]

function formatSegment(seg: string): string {
  return seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return ""
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return "Just now"
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

function ResultIcon({ type }: { type: SearchResultItem["type"] }) {
  if (type === "goal") return <Target className="h-3.5 w-3.5 text-primary" />
  if (type === "task") return <CheckSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
  if (type === "objective") return <Compass className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
  return <Users className="h-3.5 w-3.5 text-muted-foreground" />
}

export default function Navbar({ user, onOpenMobileMenu }: NavbarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const [cmdOpen, setCmdOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([])
  const [searching, setSearching] = useState(false)

  const [activeCycle, setActiveCycle] = useState<ActiveCycle | null>(null)
  const [notifications, setNotifications] = useState<ApiNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifDropdown, setShowNotifDropdown] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  const breadcrumbs = useMemo(() => {
    return pathname.split("/").filter(Boolean).map(formatSegment)
  }, [pathname])

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<{ items: ApiNotification[]; unread_count: number }>(
        "/notifications",
        { cache: "no-store" }
      )
      setNotifications(Array.isArray(data?.items) ? data.items : [])
      setUnreadCount(typeof data?.unread_count === "number" ? data.unread_count : 0)
    } catch {
      // Keep UI quiet on transient network failures
    }
  }, [])

  const loadActiveCycle = useCallback(async () => {
    try {
      const cycle = await apiFetch<ActiveCycle | null>("/cycles/active", { cache: "no-store" })
      setActiveCycle(cycle && cycle.name ? cycle : null)
    } catch {
      setActiveCycle(null)
    }
  }, [])

  // Initial load + 60s polling (works seamlessly on serverless Vercel & Docker)
  useEffect(() => {
    loadNotifications()
    loadActiveCycle()
    const timer = window.setInterval(loadNotifications, 60_000)
    const onCycleUpdate = () => loadActiveCycle()
    window.addEventListener("cycle-updated", onCycleUpdate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("cycle-updated", onCycleUpdate)
    }
  }, [loadNotifications, loadActiveCycle])

  // Debounced live backend search inside Cmd+K palette
  useEffect(() => {
    const trimmed = query.trim()
    if (!cmdOpen || trimmed.length < 2) {
      setSearchResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    const handle = window.setTimeout(async () => {
      try {
        const res = await apiFetch<{ results: SearchResultItem[] }>(
          `/search?q=${encodeURIComponent(trimmed)}&limit=5`,
          { cache: "no-store" }
        )
        setSearchResults(Array.isArray(res?.results) ? res.results : [])
      } catch {
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 220)
    return () => window.clearTimeout(handle)
  }, [query, cmdOpen])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCmdOpen((open) => !open)
      }
      if (e.key === "Escape") {
        setCmdOpen(false)
        setShowNotifDropdown(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleMarkOneRead = async (id: number) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH" })
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
      setUnreadCount((c) => Math.max(0, c - 1))
    } catch {
      // ignore
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await apiFetch("/notifications/read-all", { method: "POST" })
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch {
      // ignore
    }
  }

  const allowedRoutes = useMemo(
    () =>
      QUICK_ROUTES.filter(
        (r) =>
          r.roles.includes(user.role) &&
          (query.trim() === "" ||
            r.label.toLowerCase().includes(query.toLowerCase()) ||
            r.group.toLowerCase().includes(query.toLowerCase()))
      ),
    [query, user.role]
  )

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {onOpenMobileMenu && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenMobileMenu}
              className="h-8 w-8 lg:hidden text-muted-foreground hover:text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
          )}

          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1
              return (
                <span key={`${crumb}-${idx}`} className="flex min-w-0 items-center gap-1.5">
                  {idx > 0 && <span className="text-muted-foreground/50">/</span>}
                  <span
                    className={cn(
                      "truncate",
                      isLast
                        ? "font-medium text-foreground"
                        : "hidden text-muted-foreground sm:inline"
                    )}
                  >
                    {crumb}
                  </span>
                </span>
              )
            })}
          </nav>

          {activeCycle && (
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground lg:inline-flex">
              <CalendarDays className="h-3 w-3 text-primary" />
              {activeCycle.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="hidden h-8 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search goals, people…</span>
            <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCmdOpen(true)}
            className="h-8 w-8 md:hidden text-muted-foreground"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </Button>

          <ThemeToggle />

          <div className="relative" ref={notifRef}>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Notifications"
              onClick={() => {
                const next = !showNotifDropdown
                setShowNotifDropdown(next)
                if (next) loadNotifications()
              }}
              className="relative h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Button>

            {showNotifDropdown && (
              <div className="surface-elevated absolute right-0 top-10 z-30 w-80 p-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <p className="text-xs font-medium text-foreground">
                    Notifications
                    {unreadCount > 0 && (
                      <span className="ml-1.5 text-muted-foreground tabular">({unreadCount})</span>
                    )}
                  </p>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-72 space-y-1 overflow-y-auto">
                  {notifications.map((notif) => (
                    <button
                      type="button"
                      key={notif.id}
                      onClick={() => !notif.is_read && handleMarkOneRead(notif.id)}
                      className={cn(
                        "w-full rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent",
                        !notif.is_read && "bg-accent/50"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-foreground">
                          {notif.title}
                        </p>
                        {!notif.is_read && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {notif.message}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground/70">
                        {formatRelativeTime(notif.created_at)}
                      </p>
                    </button>
                  ))}

                  {notifications.length === 0 && (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                      You&apos;re all caught up.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ModalSurface
        open={cmdOpen}
        onClose={() => {
          setCmdOpen(false)
          setQuery("")
        }}
        className="max-w-lg overflow-hidden p-0"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search goals, tasks, people, or jump to a page…"
            className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-2">
          {/* Live DB search results */}
          {query.trim().length >= 2 && (
            <div>
              <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {searching ? "Searching workspace…" : "Workspace results"}
              </p>
              {searchResults.length > 0 ? (
                searchResults.map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={() => {
                      router.push(item.href)
                      setCmdOpen(false)
                      setQuery("")
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <ResultIcon type={item.type} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">
                          {item.title}
                        </span>
                        <span className="block truncate text-[11px] capitalize text-muted-foreground">
                          {item.type} · {item.subtitle}
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))
              ) : !searching ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No workspace records matched &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : null}
            </div>
          )}

          {/* Quick route jumps */}
          {allowedRoutes.length > 0 && (
            <div>
              <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Quick jump
              </p>
              {allowedRoutes.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    router.push(item.href)
                    setCmdOpen(false)
                    setQuery("")
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                >
                  <span className="flex items-center gap-2.5">
                    {item.group === "Actions" ? (
                      <Target className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span className="font-medium text-foreground">{item.label}</span>
                    <span className="text-[11px] text-muted-foreground">{item.group}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </div>
      </ModalSurface>
    </>
  )
}
