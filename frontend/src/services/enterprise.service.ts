/**
 * Enterprise V2 API Service — unified on the shared apiFetch client.
 */

import { API_URL, apiFetch } from "@/lib/api"
import { getGeminiKeyMode, getCustomGeminiKey } from "@/lib/gemini-storage"

function buildGeminiHeaders(): Record<string, string> | undefined {
  if (getGeminiKeyMode() === "custom") {
    const customKey = getCustomGeminiKey()
    if (customKey) return { "X-Gemini-Key": customKey }
  }
  return undefined
}

const apiFetchRaw = <T = unknown>(path: string): Promise<T> =>
  apiFetch<T>(path, { cache: "no-store" })

const apiPostRaw = <T = unknown>(path: string, body?: unknown): Promise<T> =>
  apiFetch<T>(path, { method: "POST", body, headers: buildGeminiHeaders() })

const apiPutRaw = <T = unknown>(path: string, body?: unknown): Promise<T> =>
  apiFetch<T>(path, { method: "PUT", body })

const apiDeleteRaw = async (path: string): Promise<void> => {
  await apiFetch<void>(path, { method: "DELETE" })
}

// ── AI Recommendations ──────────────────────────────────────────────
export const getManagerRecommendations = (targetId: number) =>
  apiFetchRaw<any>(`/ai-recommend/manager/${targetId}`)

export const getEmployeeRecommendations = (taskId: number) =>
  apiFetchRaw<any>(`/ai-recommend/employee/${taskId}`)

export const getTeamSuggestion = (targetId: number) =>
  apiFetchRaw<any>(`/ai-recommend/team/${targetId}`)

// ── Workload Intelligence ───────────────────────────────────────────
export const getWorkloadHeatmap = (department?: string) =>
  apiFetchRaw<any>(`/workload/heatmap${department ? `?department=${department}` : ""}`)

export const getRebalanceSuggestions = () =>
  apiFetchRaw<any>(`/workload/rebalance-suggestions`)

export const getPerformanceTrend = (userId: number, period = 90) =>
  apiFetchRaw<any>(`/workload/trend/${userId}?period=${period}`)

export const getProductivityInsights = () =>
  apiFetchRaw<any>(`/workload/productivity-insights`)

// ── Risk Prediction ─────────────────────────────────────────────────
export const getBurnoutRisk = (userId: number) =>
  apiFetchRaw<any>(`/risk/burnout/${userId}`)

export const scanSlaViolations = () =>
  apiPostRaw<any>(`/risk/scan-sla`)

// ── Capacity Planning ───────────────────────────────────────────────
export const getCapacityForecast = (department?: string) =>
  apiFetchRaw<any>(`/capacity/forecast${department ? `?department=${department}` : ""}`)

export const getSuccessionRisk = () =>
  apiFetchRaw<any>(`/capacity/succession-risk`)

// ── Gamification ────────────────────────────────────────────────────
export const getGlobalLeaderboard = () =>
  apiFetchRaw<any>(`/gamification/leaderboard`)

export const getTeamLeaderboard = () =>
  apiFetchRaw<any>(`/gamification/team-leaderboard`)

export const getMyPoints = () =>
  apiFetchRaw<any>(`/gamification/my-points`)

export const getMyTransactions = () =>
  apiFetchRaw<any>(`/gamification/my-transactions`)

// ── Talent Search ───────────────────────────────────────────────────
export const searchTalent = (skills: string, minProficiency = 0, department?: string) => {
  const params = new URLSearchParams({ skills })
  if (minProficiency > 0) params.set("min_proficiency", String(minProficiency))
  if (department) params.set("department", department)
  return apiFetchRaw<any>(`/talent/search?${params}`)
}

// ── Strategic Objectives (OKR Alignment) ────────────────────────────
export const listStrategicObjectives = () =>
  apiFetchRaw<any[]>(`/strategic-objectives`)

export const createStrategicObjective = (data: any) =>
  apiPostRaw<any>(`/strategic-objectives`, data)

export const getStrategicObjective = (id: number) =>
  apiFetchRaw<any>(`/strategic-objectives/${id}`)

export const updateStrategicObjective = (id: number, data: any) =>
  apiPutRaw<any>(`/strategic-objectives/${id}`, data)

export const deleteStrategicObjective = (id: number) =>
  apiDeleteRaw(`/strategic-objectives/${id}`)

export const linkTargetToObjective = (objectiveId: number, targetId: number) =>
  apiPostRaw<any>(`/strategic-objectives/${objectiveId}/link-target?target_id=${targetId}`)

export const getAlignmentTree = (objectiveId: number) =>
  apiFetchRaw<any>(`/strategic-objectives/${objectiveId}/alignment-tree`)

// ── Dependencies ────────────────────────────────────────────────────
export const getTaskDependencies = (taskId: number) =>
  apiFetchRaw<any>(`/dependencies/task/${taskId}`)

export const addDependency = (taskId: number, dependsOnId: number) =>
  apiPostRaw<any>(`/dependencies/add?task_id=${taskId}&depends_on_id=${dependsOnId}`)

export const removeDependency = (taskId: number, dependsOnId: number) =>
  apiDeleteRaw(`/dependencies/remove?task_id=${taskId}&depends_on_id=${dependsOnId}`)

export const getBlockedTasks = (targetId?: number) =>
  apiFetchRaw<any>(`/dependencies/blocked-tasks${targetId ? `?target_id=${targetId}` : ""}`)

export const getDagGraph = (targetId: number) =>
  apiFetchRaw<any>(`/dependencies/dag-graph/${targetId}`)

export const getImpactAnalysis = (taskId: number) =>
  apiFetchRaw<any>(`/dependencies/impact-analysis/${taskId}`)

// ── Compliance ──────────────────────────────────────────────────────
export const getComplianceAuditExport = (entityType?: string, skip = 0, limit = 500) =>
  apiFetchRaw<any>(`/admin/compliance/audit-export?skip=${skip}&limit=${limit}${entityType ? `&entity_type=${entityType}` : ""}`)

// ── Skill Intelligence ──────────────────────────────────────────────
export const uploadResume = (file: File, aiProvider = "gemini", aiModel = "gemini-2.5-flash") => {
  const formData = new FormData()
  formData.append("file", file)

  const headers: Record<string, string> = {}
  if (getGeminiKeyMode() === "custom") {
    const customKey = getCustomGeminiKey()
    if (customKey) headers["X-Gemini-Key"] = customKey
  }

  return fetch(`${API_URL}/skills/upload-resume?ai_provider=${aiProvider}&ai_model=${aiModel}`, {
    method: "POST",
    credentials: "include",
    headers,
    body: formData,
  }).then(async (res) => {
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(typeof err?.detail === "string" ? err.detail : `API error ${res.status}`)
    }
    return res.json()
  })
}

export const getSkillProfile = (userId: number) =>
  apiFetchRaw<any>(`/skills/profile/${userId}`)

export const getLearningRecommendations = (userId: number) =>
  apiFetchRaw<any>(`/skills/learning-recommendations/${userId}`)

// ── Targets & Tasks ─────────────────────────────────────────────────
export const createTarget = (data: any) =>
  apiPostRaw<any>(`/targets`, data)

export const listTargets = () =>
  apiFetchRaw<any[]>(`/targets`)

export const createTask = (data: any) =>
  apiPostRaw<any>(`/tasks`, data)

export const listTasks = (targetId?: number) =>
  apiFetchRaw<any[]>(targetId ? `/tasks?target_id=${targetId}` : `/tasks`)

export const autoAssignTask = (taskId: number, aiProvider = "gemini", aiModel = "gemini-2.5-flash") =>
  apiPostRaw<any>(`/tasks/${taskId}/auto-assign?ai_provider=${aiProvider}&ai_model=${aiModel}`)

export const updateTarget = (targetId: number, data: any) =>
  apiPutRaw<any>(`/targets/${targetId}`, data)

export const deleteTarget = (targetId: number) =>
  apiDeleteRaw(`/targets/${targetId}`)

export const updateTask = (taskId: number, data: any) =>
  apiPutRaw<any>(`/tasks/${taskId}`, data)

export const deleteTask = (taskId: number) =>
  apiDeleteRaw(`/tasks/${taskId}`)

// ── Team Members ────────────────────────────────────────────────────
export const getTeamMembers = () =>
  apiFetchRaw<any[]>(`/manager/team-members`)
