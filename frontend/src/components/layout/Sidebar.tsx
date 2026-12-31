"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Activity,
  Award,
  BarChart3,
  Brain,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Cpu,
  FileText,
  Flame,
  Gamepad2,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  ListTodo,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  Search,
  Settings,
  Shield,
  Target,
  Trophy,
  Users,
  Zap,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import BrandLogo from "./BrandLogo"
import { ExpandablePanel, SharedTabIndicator } from "@/components/motion/primitives"

type NavLink = {
  title: string
  href: string
  icon: React.ElementType
  section: string
}

const links: NavLink[] = [
  // Employee
  { title: "Dashboard", href: "/employee/dashboard", icon: LayoutDashboard, section: "Employee" },
  { title: "Assigned Tasks", href: "/employee/tasks", icon: ListTodo, section: "Employee" },
  { title: "My Team", href: "/employee/my-team", icon: Users, section: "Employee" },
  { title: "Goals", href: "/employee/goals", icon: Target, section: "Employee" },
  { title: "Check-ins", href: "/employee/checkins", icon: CalendarDays, section: "Employee" },
  { title: "AI Insights", href: "/employee/ai-insights", icon: Brain, section: "Employee" },
  { title: "Performance", href: "/employee/performance", icon: Activity, section: "Employee" },
  { title: "Skill Profile", href: "/employee/skill-profile", icon: GraduationCap, section: "Employee" },
  { title: "Gamification", href: "/employee/gamification", icon: Gamepad2, section: "Employee" },
  { title: "Leaderboard", href: "/employee/leaderboard", icon: Trophy, section: "Employee" },
  // Manager
  { title: "Overview", href: "/manager/dashboard", icon: Users, section: "Manager" },
  { title: "Tasks", href: "/manager/tasks", icon: ListTodo, section: "Manager" },
  { title: "Dependencies", href: "/manager/dependencies", icon: GitBranch, section: "Manager" },
  { title: "My Team", href: "/manager/my-team", icon: Users, section: "Manager" },
  { title: "Approvals", href: "/manager/approvals", icon: ClipboardCheck, section: "Manager" },
  { title: "Comments", href: "/manager/comments", icon: MessageSquare, section: "Manager" },
  { title: "Predictions", href: "/manager/predictions", icon: Zap, section: "Manager" },
  { title: "Workload", href: "/manager/workload", icon: Flame, section: "Manager" },
  { title: "Capacity Simulator", href: "/manager/simulator", icon: Cpu, section: "Manager" },
  // Admin
  { title: "Overview", href: "/admin/dashboard", icon: LayoutDashboard, section: "Admin" },
  { title: "Objectives", href: "/admin/objectives", icon: Compass, section: "Admin" },
  { title: "Targets", href: "/admin/targets", icon: Target, section: "Admin" },
  { title: "Analytics", href: "/admin/org-analytics", icon: BarChart3, section: "Admin" },
  { title: "Users", href: "/admin/users", icon: Users, section: "Admin" },
  { title: "Managers", href: "/admin/managers", icon: Users, section: "Admin" },
  { title: "Talent Search", href: "/admin/talent-search", icon: Search, section: "Admin" },
  { title: "Capacity", href: "/admin/capacity", icon: PieChart, section: "Admin" },
  { title: "Recognition", href: "/admin/recognition", icon: Award, section: "Admin" },
  { title: "Audit Logs", href: "/admin/audit-logs", icon: FileText, section: "Admin" },
  { title: "Cycles", href: "/admin/cycles", icon: CalendarDays, section: "Admin" },
  { title: "Escalations", href: "/admin/escalations", icon: Shield, section: "Admin" },
  // System
  { title: "System Settings", href: "/admin/system-settings", icon: Settings, section: "System" },
  { title: "Platform Health", href: "/admin/platform-health", icon: Activity, section: "System" },
  // Account
  { title: "Settings", href: "/settings", icon: Settings, section: "Account" },
]

const SECTION_ORDER = ["Employee", "Manager", "Admin", "System", "Account"]

type SidebarProps = {
  onClose?: () => void
  isMobile?: boolean
}

export default function Sidebar({ onClose, isMobile }: SidebarProps = {}) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)

  const role = user && "role" in user ? user.role : ""

  const visibleLinks = links.filter((link) => {
    if (!role) return false
    if (link.section === "Account") return true
    if (role === "super_admin") return true
    if (role === "admin" && link.section === "Admin") return true
    if (role === "manager" && link.section === "Manager") return true
    if (role === "employee" && link.section === "Employee") return true
    return false
  })

  // Keep the active section expanded by default; collapse secondary sections for super_admin
  const activeSection = visibleLinks.find(
    (l) => pathname === l.href || pathname.startsWith(l.href + "/")
  )?.section

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    if (role === "super_admin") {
      return {
        Admin: true,
        Manager: activeSection === "Manager",
        Employee: activeSection === "Employee",
        System: activeSection === "System",
        Account: true,
      }
    }
    return { Employee: true, Manager: true, Admin: true, System: true, Account: true }
  })

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }))
  }

  const sections = SECTION_ORDER.filter((sec) =>
    visibleLinks.some((link) => link.section === sec)
  )

  const handleSignOut = () => {
    logout()
    router.replace("/login")
  }

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "GF"

  return (
    <aside
      className={cn(
        "flex h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
        !isMobile && "sticky top-0 hidden lg:flex",
        collapsed && !isMobile ? "w-16" : "w-60"
      )}
    >
      {/* ── Brand Header ── */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-sidebar-border",
          collapsed && !isMobile ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link href="/" className="min-w-0">
          <BrandLogo size="sm" hideSubtitle collapsed={collapsed && !isMobile} />
        </Link>
        {!isMobile && !collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {!isMobile && collapsed && (
        <div className="flex justify-center border-b border-sidebar-border py-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        {sections.map((section) => {
          const sectionLinks = visibleLinks.filter((l) => l.section === section)
          const isCollapsible = role === "super_admin" && sections.length > 2 && !collapsed
          const isOpen = isCollapsible ? openSections[section] ?? section === activeSection : true

          return (
            <div key={section} className="mb-3">
              {!collapsed &&
                (isCollapsible ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(section)}
                    className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>{section}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        !isOpen && "-rotate-90"
                      )}
                    />
                  </button>
                ) : (
                  <p className="mb-1 px-2 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    {section}
                  </p>
                ))}

              <ExpandablePanel open={isOpen}>
                <div className="space-y-0.5">
                  {sectionLinks.map((link) => {
                    const Icon = link.icon
                    const active = pathname === link.href || pathname.startsWith(link.href + "/")

                    let displayTitle = link.title
                    if (link.href === "/admin/managers") {
                      if (role === "super_admin") displayTitle = "Teams"
                      if (role === "admin") displayTitle = "My Team"
                    }

                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={onClose}
                        title={collapsed ? displayTitle : undefined}
                        className={cn(
                          "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                          collapsed && !isMobile && "justify-center px-0",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
                        )}
                      >
                        {active && (
                          <SharedTabIndicator
                            layoutId={isMobile ? "sidebar-active-mobile" : "sidebar-active"}
                            className="absolute inset-0 rounded-md bg-sidebar-accent"
                          />
                        )}
                        {active && !collapsed && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-primary" />
                        )}
                        <Icon
                          className={cn(
                            "relative z-10 h-4 w-4 shrink-0",
                            active ? "text-primary" : "text-muted-foreground/80"
                          )}
                        />
                        {!(collapsed && !isMobile) && (
                          <span className="relative z-10 truncate">{displayTitle}</span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </ExpandablePanel>
            </div>
          )
        })}
      </nav>

      {/* ── Single Unified User Footer ── */}
      {user && (
        <div className="shrink-0 border-t border-sidebar-border p-3">
          <div
            className={cn(
              "flex items-center gap-2.5",
              collapsed && !isMobile && "flex-col justify-center gap-2"
            )}
          >
            <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-primary/10 text-[11px] font-semibold text-primary">
              {"profile_picture_url" in user && user.profile_picture_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.profile_picture_url}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            {!(collapsed && !isMobile) && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium leading-tight text-foreground">
                  {user.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] capitalize text-muted-foreground">
                  {role.replace("_", " ")}
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}
