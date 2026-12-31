"use client"

import React, { useState } from "react"
import { ShieldAlert, ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"

export default function ImpersonationBanner() {
  const { user, impersonationStatus, restoreAdminSession } = useAuth()
  const [restoring, setRestoring] = useState(false)

  if (!impersonationStatus?.impersonating) {
    return null
  }

  const handleRestore = async () => {
    try {
      setRestoring(true)
      await restoreAdminSession()
    } catch (err) {
      console.error("Failed to restore Super Admin session:", err)
      setRestoring(false)
    }
  }

  return (
    <aside
      aria-label="Impersonation alert"
      className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40 bg-gradient-to-r from-amber-950/90 via-amber-900/90 to-amber-950/90 px-4 py-2 text-xs text-amber-200 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 animate-pulse" />
        <span>
          <strong>Impersonation Active:</strong> Viewing platform as{" "}
          <span className="font-semibold text-white underline underline-offset-2">
            {user?.name || "Target User"}
          </span>{" "}
          ({user?.role}) &mdash; Initiated by Super Admin #{impersonationStatus.actor_id}.
        </span>
      </div>

      <Button
        size="sm"
        variant="outline"
        onClick={handleRestore}
        disabled={restoring}
        className="h-7 shrink-0 gap-1.5 border-amber-400/50 bg-amber-500/20 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 hover:text-white"
      >
        {restoring ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Restoring Admin...
          </>
        ) : (
          <>
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit Impersonation
          </>
        )}
      </Button>
    </aside>
  )
}
