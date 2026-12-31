"use client"

import { useCallback, useEffect, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Compass,
  GitBranch,
  Link2,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import StatsCard from "@/components/dashboard/StatsCard"
import { EmptyState } from "@/components/ui/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AnimatedProgressBar,
  ExpandablePanel,
  ModalSurface,
  StaggerItem,
  StaggerList,
} from "@/components/motion/primitives"
import {
  createStrategicObjective,
  deleteStrategicObjective,
  getAlignmentTree,
  linkTargetToObjective,
  listStrategicObjectives,
  listTargets,
} from "@/services/enterprise.service"
import { cn } from "@/lib/utils"

type ObjectiveItem = {
  id: number
  title: string
  description: string | null
  pillar: string | null
  progress: number
  target_value: number | null
  current_value: number | null
  unit: string | null
  status: string
  targets_count: number
}

type TargetItem = {
  id: number
  title: string
  progress: number
  status: string
  strategic_objective_id?: number | null
}

type AlignmentNode = {
  id: number
  title: string
  type: "objective" | "target" | "task" | "goal"
  progress: number
  status: string
  owner: string
  children: AlignmentNode[]
}

const NODE_META: Record<AlignmentNode["type"], { label: string; color: string }> = {
  objective: { label: "Objective", color: "text-primary" },
  target: { label: "Target", color: "text-sky-600 dark:text-sky-400" },
  task: { label: "Task", color: "text-amber-600 dark:text-amber-400" },
  goal: { label: "Goal", color: "text-emerald-600 dark:text-emerald-400" },
}

function AlignmentTreeBranch({
  node,
  depth = 0,
  expanded,
  onToggle,
}: {
  node: AlignmentNode
  depth?: number
  expanded: Record<string, boolean>
  onToggle: (key: string) => void
}) {
  const key = `${node.type}-${node.id}`
  const hasChildren = Array.isArray(node.children) && node.children.length > 0
  const isOpen = expanded[key] ?? depth < 2
  const meta = NODE_META[node.type] || NODE_META.goal

  return (
    <div className={cn(depth > 0 && "ml-5 border-l border-border pl-4")}>
      <div
        onClick={() => hasChildren && onToggle(key)}
        className={cn(
          "flex items-center justify-between gap-4 rounded-md px-3 py-2.5 transition-colors",
          hasChildren ? "cursor-pointer hover:bg-accent/60" : ""
        )}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {hasChildren ? (
              isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              )
            ) : (
              <span className="ml-1 mr-1 h-1.5 w-1.5 shrink-0 rounded-full bg-border" />
            )}
            <span className={cn("text-[10px] font-semibold uppercase tracking-[0.08em]", meta.color)}>
              {meta.label}
            </span>
            <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] capitalize text-muted-foreground">
              {node.status}
            </span>
            <span className="text-[11px] text-muted-foreground">{node.owner}</span>
          </div>
          <p className="truncate text-sm font-medium text-foreground">{node.title}</p>
          <AnimatedProgressBar value={node.progress} className="max-w-xs" />
        </div>
        <span className="shrink-0 font-mono text-xs font-semibold text-foreground tabular">
          {Math.round(node.progress || 0)}%
        </span>
      </div>

      {hasChildren && (
        <ExpandablePanel open={isOpen}>
          <div className="mt-0.5 space-y-0.5">
            {node.children.map((child) => (
              <AlignmentTreeBranch
                key={`${child.type}-${child.id}`}
                node={child}
                depth={depth + 1}
                expanded={expanded}
                onToggle={onToggle}
              />
            ))}
          </div>
        </ExpandablePanel>
      )}
    </div>
  )
}

export default function StrategicObjectivesPage() {
  const [objectives, setObjectives] = useState<ObjectiveItem[]>([])
  const [targets, setTargets] = useState<TargetItem[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [tree, setTree] = useState<AlignmentNode | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [treeLoading, setTreeLoading] = useState(false)
  const [error, setError] = useState("")

  const [createOpen, setCreateOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkTargetId, setLinkTargetId] = useState("")
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [pillar, setPillar] = useState("Operational Excellence")

  const loadData = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [objs, tgts] = await Promise.all([
        listStrategicObjectives(),
        listTargets().catch(() => []),
      ])
      const objList = Array.isArray(objs) ? objs : []
      setObjectives(objList)
      setTargets(Array.isArray(tgts) ? tgts : [])
      setSelectedId((prev) => prev ?? (objList.length > 0 ? objList[0].id : null))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load strategic objectives.")
    } finally {
      setLoading(false)
    }
  }, [])

  const loadTree = useCallback(async (objId: number) => {
    setTreeLoading(true)
    try {
      const data = await getAlignmentTree(objId)
      setTree(data)
    } catch {
      setTree(null)
    } finally {
      setTreeLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (selectedId !== null) {
      loadTree(selectedId)
    } else {
      setTree(null)
    }
  }, [selectedId, loadTree])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    setError("")
    try {
      const created = await createStrategicObjective({
        title: title.trim(),
        description: description.trim() || null,
        pillar: pillar.trim() || null,
        status: "active",
      })
      setTitle("")
      setDescription("")
      setCreateOpen(false)
      await loadData()
      if (created?.id) setSelectedId(created.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create objective.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    setError("")
    try {
      await deleteStrategicObjective(id)
      const nextList = objectives.filter((o) => o.id !== id)
      setObjectives(nextList)
      setSelectedId(nextList.length > 0 ? nextList[0].id : null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete objective.")
    }
  }

  const handleLinkTarget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId || !linkTargetId) return
    setSaving(true)
    setError("")
    try {
      await linkTargetToObjective(selectedId, Number(linkTargetId))
      setLinkOpen(false)
      setLinkTargetId("")
      await Promise.all([loadData(), loadTree(selectedId)])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link target.")
    } finally {
      setSaving(false)
    }
  }

  const totalLinked = objectives.reduce((acc, o) => acc + (o.targets_count || 0), 0)
  const avgRollup =
    objectives.length > 0
      ? Math.round(objectives.reduce((acc, o) => acc + (o.progress || 0), 0) / objectives.length)
      : 0
  const activeCount = objectives.filter((o) => o.status === "active").length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="OKR alignment"
          title="Strategic objectives"
          description="Connect top-level company objectives down through targets, tasks, and employee goals."
          actions={
            <>
              {selectedId && targets.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5"
                  onClick={() => setLinkOpen(true)}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Link target
                </Button>
              )}
              <Button size="sm" className="h-9 gap-1.5" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                New objective
              </Button>
            </>
          }
        />

        {error && (
          <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <StaggerList className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StaggerItem>
            <StatsCard label="Objectives" value={String(objectives.length)} change="Company-wide" trend="neutral" icon={Compass} />
          </StaggerItem>
          <StaggerItem>
            <StatsCard label="Active" value={String(activeCount)} change="Currently tracked" trend="neutral" icon={GitBranch} />
          </StaggerItem>
          <StaggerItem>
            <StatsCard label="Linked targets" value={String(totalLinked)} change="Cascaded downward" trend="neutral" icon={Target} />
          </StaggerItem>
          <StaggerItem>
            <StatsCard
              label="Avg rollup"
              value={`${avgRollup}%`}
              change={avgRollup >= 60 ? "Healthy alignment" : "Needs momentum"}
              trend={avgRollup >= 60 ? "up" : "neutral"}
              icon={TrendingUp}
            />
          </StaggerItem>
        </StaggerList>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card space-y-3 p-5 lg:col-span-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-16 w-full" />
              ))}
            </div>
            <div className="surface-card space-y-3 p-5 lg:col-span-8">
              <div className="skeleton h-6 w-48" />
              <div className="skeleton h-40 w-full" />
            </div>
          </div>
        ) : objectives.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No strategic objectives yet"
            description="Create a top-level objective to visualize how department targets and employee goals roll up."
            action={
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                Create first objective
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Objective list */}
            <section className="surface-card divide-y divide-border overflow-hidden lg:col-span-4">
              {objectives.map((obj) => {
                const isSelected = obj.id === selectedId
                return (
                  <div
                    key={obj.id}
                    onClick={() => setSelectedId(obj.id)}
                    className={cn(
                      "cursor-pointer space-y-2 p-4 transition-colors hover:bg-accent/50",
                      isSelected && "bg-accent/70 border-l-2 border-l-primary"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {obj.pillar && (
                          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                            {obj.pillar}
                          </p>
                        )}
                        <h3 className="mt-0.5 truncate text-sm font-medium text-foreground">
                          {obj.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(obj.id)
                        }}
                        aria-label={`Delete ${obj.title}`}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <AnimatedProgressBar value={obj.progress} />
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{obj.targets_count} linked targets</span>
                      <span className="font-mono font-medium text-foreground tabular">
                        {Math.round(obj.progress || 0)}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </section>

            {/* Interactive Alignment Tree */}
            <section className="surface-card p-5 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-sm font-medium text-foreground">Alignment tree</h2>
                  <p className="text-xs text-muted-foreground">
                    Objective → Target → Task → Goal live rollup
                  </p>
                </div>
              </div>

              {treeLoading ? (
                <div className="space-y-3">
                  <div className="skeleton h-14 w-full" />
                  <div className="ml-6 skeleton h-12 w-5/6" />
                  <div className="ml-12 skeleton h-12 w-4/6" />
                </div>
              ) : tree ? (
                <AlignmentTreeBranch
                  node={tree}
                  expanded={expanded}
                  onToggle={(key) =>
                    setExpanded((prev) => ({ ...prev, [key]: !(prev[key] ?? true) }))
                  }
                />
              ) : (
                <EmptyState
                  icon={GitBranch}
                  title="Select an objective"
                  description="Choose a strategic objective on the left to inspect its full alignment hierarchy."
                />
              )}
            </section>
          </div>
        )}

        {/* Create Objective Modal */}
        <ModalSurface open={createOpen} onClose={() => setCreateOpen(false)} className="max-w-md p-6">
          <h2 className="text-base font-semibold text-foreground">New strategic objective</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Anchor department targets under a measurable company priority.
          </p>
          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="obj-title" className="text-xs font-medium text-foreground">Title</label>
              <Input
                id="obj-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Accelerate enterprise onboarding"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="obj-pillar" className="text-xs font-medium text-foreground">Strategic pillar</label>
              <Input
                id="obj-pillar"
                value={pillar}
                onChange={(e) => setPillar(e.target.value)}
                placeholder="Revenue Growth / Innovation"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="obj-desc" className="text-xs font-medium text-foreground">Description</label>
              <Input
                id="obj-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional outcome context"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving || !title.trim()}>
                {saving ? "Creating…" : "Create objective"}
              </Button>
            </div>
          </form>
        </ModalSurface>

        {/* Link Target Modal */}
        <ModalSurface open={linkOpen} onClose={() => setLinkOpen(false)} className="max-w-md p-6">
          <h2 className="text-base font-semibold text-foreground">Link target to objective</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose an existing department target to roll up into this objective.
          </p>
          <form onSubmit={handleLinkTarget} className="mt-5 space-y-4">
            <select
              value={linkTargetId}
              onChange={(e) => setLinkTargetId(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              required
            >
              <option value="">Select a target…</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  #{t.id} · {t.title} ({Math.round(t.progress || 0)}%)
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setLinkOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving || !linkTargetId}>
                {saving ? "Linking…" : "Link target"}
              </Button>
            </div>
          </form>
        </ModalSurface>
      </div>
    </DashboardLayout>
  )
}
