"use client"

import { useCallback, useEffect, useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Link2,
  Plus,
  Trash2,
} from "lucide-react"
import DashboardLayout from "@/components/layout/DashboardLayout"
import { PageHeader } from "@/components/layout/PageHeader"
import { EmptyState } from "@/components/ui/EmptyState"
import { Button } from "@/components/ui/button"
import { AnimatedProgressBar, ModalSurface } from "@/components/motion/primitives"
import {
  addDependency,
  getBlockedTasks,
  getDagGraph,
  getImpactAnalysis,
  listTargets,
  removeDependency,
} from "@/services/enterprise.service"
import { cn } from "@/lib/utils"

type TargetItem = { id: number; title: string; progress: number }
type DagNode = { id: number; title: string; status: string; progress: number }
type DagEdge = { source: number; target: number; depends_on_id: number; task_id: number }
type BlockedItem = {
  task_id: number
  title: string
  status: string
  blockers_count: number
  blocking_dependencies: { id: number; title: string; status: string }[]
}
type ImpactResult = {
  source_task_id: number
  source_task_title: string
  affected_tasks: { task_id: number; title: string; status: string }[]
  affected_targets: { target_id: number; title: string }[]
  total_affected_tasks: number
  total_affected_targets: number
  estimated_delay_days: number
}

export default function DependenciesPage() {
  const [targets, setTargets] = useState<TargetItem[]>([])
  const [targetId, setTargetId] = useState<number | null>(null)
  const [nodes, setNodes] = useState<DagNode[]>([])
  const [edges, setEdges] = useState<DagEdge[]>([])
  const [blocked, setBlocked] = useState<BlockedItem[]>([])
  const [impact, setImpact] = useState<ImpactResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [addOpen, setAddOpen] = useState(false)
  const [newTaskId, setNewTaskId] = useState("")
  const [newDependsOnId, setNewDependsOnId] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    listTargets()
      .then((data) => {
        const list = Array.isArray(data) ? data : []
        setTargets(list)
        if (list.length > 0) setTargetId(list[0].id)
        else setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const loadGraph = useCallback(async (tid: number) => {
    setLoading(true)
    setError("")
    try {
      const [dag, blk] = await Promise.all([
        getDagGraph(tid),
        getBlockedTasks(tid).catch(() => ({ blocked_tasks: [] })),
      ])
      setNodes(Array.isArray(dag?.nodes) ? dag.nodes : [])
      setEdges(Array.isArray(dag?.edges) ? dag.edges : [])
      setBlocked(Array.isArray(blk?.blocked_tasks) ? blk.blocked_tasks : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dependency graph.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (targetId !== null) {
      loadGraph(targetId)
      setImpact(null)
    }
  }, [targetId, loadGraph])

  const handleInspectImpact = async (taskId: number) => {
    setError("")
    try {
      const res = await getImpactAnalysis(taskId)
      setImpact(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze impact.")
    }
  }

  const handleAddEdge = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetId || !newTaskId || !newDependsOnId) return
    setSaving(true)
    setError("")
    try {
      await addDependency(Number(newTaskId), Number(newDependsOnId))
      setAddOpen(false)
      setNewTaskId("")
      setNewDependsOnId("")
      await loadGraph(targetId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add dependency (check for cycles).")
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveEdge = async (taskId: number, dependsOnId: number) => {
    if (!targetId) return
    setError("")
    try {
      await removeDependency(taskId, dependsOnId)
      await loadGraph(targetId)
      setImpact(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove dependency.")
    }
  }

  const nodeTitle = (id: number) => nodes.find((n) => n.id === id)?.title || `Task #${id}`
  const blockedIds = new Set(blocked.map((b) => b.task_id))

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Execution planning"
          title="Task dependencies & impact"
          description="Map upstream blockers with automatic cycle detection and simulate downstream slip impact."
          actions={
            <>
              {targets.length > 0 && (
                <select
                  value={targetId ?? ""}
                  onChange={(e) => setTargetId(Number(e.target.value))}
                  aria-label="Select target"
                  className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground"
                >
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.id} · {t.title}
                    </option>
                  ))}
                </select>
              )}
              <Button
                size="sm"
                className="h-9 gap-1.5"
                disabled={nodes.length < 2}
                onClick={() => setAddOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Add dependency
              </Button>
            </>
          }
        />

        {error && (
          <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {/* Blocked tasks alert strip */}
        {blocked.length > 0 && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              <span>{blocked.length} blocked task{blocked.length === 1 ? "" : "s"} in this target</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {blocked.map((b) => (
                <button
                  type="button"
                  key={b.task_id}
                  onClick={() => handleInspectImpact(b.task_id)}
                  className="rounded-md border border-amber-500/30 bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent"
                >
                  {b.title}{" "}
                  <span className="font-mono text-muted-foreground">({b.blockers_count} blocker{b.blockers_count === 1 ? "" : "s"})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card space-y-3 p-5 lg:col-span-7">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-16 w-full" />
              ))}
            </div>
            <div className="surface-card space-y-3 p-5 lg:col-span-5">
              <div className="skeleton h-40 w-full" />
            </div>
          </div>
        ) : targets.length === 0 || nodes.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="No tasks available for dependency mapping"
            description="Create at least two tasks under a target in Manager Tasks to build a dependency graph."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Nodes & Edges */}
            <div className="space-y-6 lg:col-span-7">
              <section className="surface-card p-5">
                <h2 className="mb-3 text-sm font-medium text-foreground">
                  Tasks in target ({nodes.length})
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {nodes.map((node) => {
                    const isBlocked = blockedIds.has(node.id)
                    const isSelected = impact?.source_task_id === node.id
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => handleInspectImpact(node.id)}
                        className={cn(
                          "space-y-2 rounded-lg border p-3.5 text-left transition-colors hover:bg-accent/50",
                          isSelected
                            ? "border-primary bg-accent/60"
                            : isBlocked
                              ? "border-amber-500/40"
                              : "border-border"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            #{node.id}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] capitalize",
                              isBlocked
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                : "border-border bg-muted text-muted-foreground"
                            )}
                          >
                            {isBlocked ? "blocked" : node.status}
                          </span>
                        </div>
                        <p className="truncate text-sm font-medium text-foreground">{node.title}</p>
                        <AnimatedProgressBar value={node.progress} />
                      </button>
                    )
                  })}
                </div>
              </section>

              <section className="surface-card p-5">
                <h2 className="mb-3 text-sm font-medium text-foreground">
                  Dependency links ({edges.length})
                </h2>
                {edges.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No dependencies defined yet. Click &ldquo;Add dependency&rdquo; to link prerequisite tasks.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {edges.map((edge) => (
                      <div
                        key={`${edge.depends_on_id}-${edge.task_id}`}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="truncate font-medium text-foreground">
                            {nodeTitle(edge.depends_on_id)}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate font-medium text-foreground">
                            {nodeTitle(edge.task_id)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEdge(edge.task_id, edge.depends_on_id)}
                          aria-label="Remove dependency"
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Downstream Slip Impact Panel */}
            <aside className="lg:col-span-5">
              <div className="surface-card p-5">
                <h2 className="text-sm font-medium text-foreground">Downstream impact simulator</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Select any task node to see what slips if it is delayed.
                </p>

                {!impact ? (
                  <div className="mt-5">
                    <EmptyState
                      icon={Link2}
                      title="No task selected"
                      description="Click a task card to trace its downstream dependency blast radius."
                    />
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                        Source task
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {impact.source_task_title}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-md border border-border p-3">
                        <p className="font-mono text-lg font-semibold text-foreground tabular">
                          {impact.total_affected_tasks}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Tasks</p>
                      </div>
                      <div className="rounded-md border border-border p-3">
                        <p className="font-mono text-lg font-semibold text-foreground tabular">
                          {impact.total_affected_targets}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Targets</p>
                      </div>
                      <div className="rounded-md border border-border p-3">
                        <p className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400 tabular">
                          +{impact.estimated_delay_days}d
                        </p>
                        <p className="text-[11px] text-muted-foreground">Est. slip</p>
                      </div>
                    </div>

                    {impact.affected_tasks.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-foreground">Affected downstream tasks</p>
                        <ul className="divide-y divide-border rounded-md border border-border">
                          {impact.affected_tasks.map((t) => (
                            <li
                              key={t.task_id}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <span className="truncate font-medium text-foreground">{t.title}</span>
                              <span className="text-muted-foreground capitalize">{t.status}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No downstream tasks depend on this task yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        <ModalSurface open={addOpen} onClose={() => setAddOpen(false)} className="max-w-md p-6">
          <h2 className="text-base font-semibold text-foreground">Add task dependency</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Cyclic chains are automatically rejected by the backend DAG check.
          </p>
          <form onSubmit={handleAddEdge} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Task (blocked)</label>
              <select
                value={newTaskId}
                onChange={(e) => setNewTaskId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                required
              >
                <option value="">Select task…</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    #{n.id} · {n.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Depends on (prerequisite)</label>
              <select
                value={newDependsOnId}
                onChange={(e) => setNewDependsOnId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                required
              >
                <option value="">Select prerequisite…</option>
                {nodes
                  .filter((n) => String(n.id) !== newTaskId)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      #{n.id} · {n.title}
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving || !newTaskId || !newDependsOnId}>
                {saving ? "Adding…" : "Add link"}
              </Button>
            </div>
          </form>
        </ModalSurface>
      </div>
    </DashboardLayout>
  )
}
