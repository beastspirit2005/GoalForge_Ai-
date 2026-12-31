"use client"

import { useEffect, useState } from "react"
import { CalendarDays, CheckCircle2, Lock, Play, Plus } from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import { EmptyState } from "@/components/ui/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AnimatedProgressBar,
  ModalSurface,
  StaggerItem,
  StaggerList,
} from "@/components/motion/primitives"
import { apiFetch } from "@/lib/api"
import { cn } from "@/lib/utils"

type CycleItem = {
  id: number
  name: string
  description: string | null
  start_date: string | null
  end_date: string | null
  status: string
  is_active: boolean
  goals_count: number
  avg_progress: number
}

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

export default function CyclesPage() {
  const [cycles, setCycles] = useState<CycleItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [activateOnCreate, setActivateOnCreate] = useState(true)

  const fetchCycles = async () => {
    setLoading(true)
    setError("")
    try {
      const data = await apiFetch<CycleItem[]>("/cycles", { cache: "no-store" })
      setCycles(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load goal cycles.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCycles()
  }, [])

  const notifyCycleUpdated = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("cycle-updated"))
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !startDate || !endDate) return
    setSaving(true)
    setError("")
    try {
      await apiFetch("/cycles", {
        method: "POST",
        body: {
          name: name.trim(),
          description: description.trim() || null,
          start_date: `${startDate}T00:00:00Z`,
          end_date: `${endDate}T23:59:59Z`,
          activate: activateOnCreate,
        },
      })
      setName("")
      setDescription("")
      setStartDate("")
      setEndDate("")
      setActivateOnCreate(true)
      setCreateOpen(false)
      await fetchCycles()
      notifyCycleUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create cycle.")
    } finally {
      setSaving(false)
    }
  }

  const handleActivate = async (id: number) => {
    setBusyId(id)
    setError("")
    try {
      await apiFetch(`/cycles/${id}/activate`, { method: "POST" })
      await fetchCycles()
      notifyCycleUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not activate cycle.")
    } finally {
      setBusyId(null)
    }
  }

  const handleClose = async (id: number) => {
    setBusyId(id)
    setError("")
    try {
      await apiFetch(`/cycles/${id}/close`, { method: "POST" })
      await fetchCycles()
      notifyCycleUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not close cycle.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administration"
          title="Goal cycles"
          description="Configure quarterly OKR cycles and track live rollup completion across deadlines."
          actions={
            <Button size="sm" className="h-9 gap-1.5" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New cycle
            </Button>
          }
        />

        {error && (
          <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="surface-card space-y-4 p-5">
                <div className="skeleton h-5 w-32" />
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-2 w-full rounded-full" />
                <div className="skeleton h-9 w-full" />
              </div>
            ))}
          </div>
        ) : cycles.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No goal cycles configured"
            description="Create your first quarterly cycle to group deadlines and display the active period in the header."
            action={
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                Create first cycle
              </Button>
            }
          />
        ) : (
          <StaggerList className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cycles.map((cycle) => (
              <StaggerItem key={cycle.id}>
                <div
                  className={cn(
                    "surface-card flex h-full flex-col justify-between gap-4 p-5",
                    cycle.is_active && "border-primary/50"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-base font-semibold tracking-tight text-foreground">
                        {cycle.name}
                      </h2>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
                          cycle.is_active
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "border-border bg-muted text-muted-foreground"
                        )}
                      >
                        {cycle.is_active ? "Active" : cycle.status}
                      </span>
                    </div>
                    {cycle.description && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {cycle.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
                    <div>
                      <p className="text-muted-foreground">Start</p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {formatDate(cycle.start_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">End</p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {formatDate(cycle.end_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Goals in window</p>
                      <p className="mt-0.5 font-mono font-semibold text-foreground tabular">
                        {cycle.goals_count}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Avg completion</p>
                      <p className="mt-0.5 font-mono font-semibold text-foreground tabular">
                        {Math.round(cycle.avg_progress)}%
                      </p>
                    </div>
                  </div>

                  <AnimatedProgressBar value={cycle.avg_progress} />

                  <div className="flex gap-2">
                    {cycle.is_active ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full gap-1.5"
                        disabled={busyId === cycle.id}
                        onClick={() => handleClose(cycle.id)}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {busyId === cycle.id ? "Closing…" : "Close cycle"}
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full gap-1.5"
                        disabled={busyId === cycle.id}
                        onClick={() => handleActivate(cycle.id)}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {busyId === cycle.id ? "Activating…" : "Set active"}
                      </Button>
                    )}
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerList>
        )}

        <ModalSurface
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          className="max-w-md p-6"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Create goal cycle</h2>
            <p className="text-xs text-muted-foreground">
              Define a quarter or planning window for goal deadlines.
            </p>
          </div>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cycle-name" className="text-xs font-medium text-foreground">
                Cycle name
              </label>
              <Input
                id="cycle-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Q1 2027"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cycle-desc" className="text-xs font-medium text-foreground">
                Description <span className="text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="cycle-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Company-wide quarterly focus"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="cycle-start" className="text-xs font-medium text-foreground">
                  Start date
                </label>
                <Input
                  id="cycle-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cycle-end" className="text-xs font-medium text-foreground">
                  End date
                </label>
                <Input
                  id="cycle-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={activateOnCreate}
                onChange={(e) => setActivateOnCreate(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Set as the active cycle immediately
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving || !name.trim() || !startDate || !endDate}>
                {saving ? "Creating…" : "Create cycle"}
              </Button>
            </div>
          </form>
        </ModalSurface>
      </div>
    </DashboardLayout>
  )
}
