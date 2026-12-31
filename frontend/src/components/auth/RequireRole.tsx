"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { BrandLoader } from "@/components/loading/BrandLoader"

interface RequireRoleProps {
  children: React.ReactNode
  roles: string[]
}

export default function RequireRole({ children, roles }: RequireRoleProps) {
  const { user, ready } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (ready) {
      if (!user) {
        router.replace("/login")
      } else if (!roles.includes(user.role)) {
        const baseRole = user.role === "super_admin" ? "admin" : user.role
        router.replace(`/${baseRole}/dashboard`)
      }
    }
  }, [user, ready, roles, router])

  if (!ready || !user || !roles.includes(user.role)) {
    return <BrandLoader label="Verifying access…" />
  }

  return <>{children}</>
}
