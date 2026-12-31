import { cn } from "@/lib/utils"

type SkeletonVariant = "employee" | "manager" | "admin" | "minimal"

/** Layout-matched streaming skeletons (zero layout shift on route load). */
export function DashboardSkeleton({
  variant = "employee",
  className,
}: {
  variant?: SkeletonVariant
  className?: string
}) {
  if (variant === "minimal") {
    return (
      <div className={cn("mx-auto w-full max-w-[1440px] space-y-6 p-6", className)} aria-busy="true">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton h-6 w-48" />
            <div className="skeleton h-4 w-72" />
          </div>
          <div className="skeleton h-9 w-28" />
        </div>
        <div className="surface-card space-y-3 p-5">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-10 w-4/5" />
        </div>
      </div>
    )
  }

  return (
    <div className={cn("mx-auto w-full max-w-[1440px] space-y-6", className)} aria-busy="true">
      {/* PageHeader skeleton */}
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="skeleton h-7 w-52" />
          <div className="skeleton h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2">
          <div className="skeleton h-9 w-24" />
          <div className="skeleton h-9 w-28" />
        </div>
      </div>

      {/* KPI Strip skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="surface-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-4 w-4 rounded-sm" />
            </div>
            <div className="skeleton h-7 w-20" />
            <div className="skeleton h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Body layout matched to role */}
      {variant === "employee" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="surface-card space-y-4 p-5 lg:col-span-8">
            <div className="skeleton h-5 w-36" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-5 w-16 rounded-full" />
                </div>
                <div className="skeleton h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
          <div className="surface-card space-y-4 p-5 lg:col-span-4">
            <div className="skeleton h-5 w-32" />
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-20 w-full" />
          </div>
        </div>
      )}

      {variant === "manager" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="surface-card space-y-3 p-5 lg:col-span-7">
            <div className="skeleton h-5 w-40" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-11 w-full" />
            ))}
          </div>
          <div className="surface-card space-y-4 p-5 lg:col-span-5">
            <div className="skeleton h-5 w-44" />
            <div className="skeleton h-56 w-full" />
          </div>
        </div>
      )}

      {variant === "admin" && (
        <>
          <div className="surface-card space-y-4 p-5">
            <div className="skeleton h-5 w-48" />
            <div className="skeleton h-64 w-full" />
          </div>
          <div className="surface-card space-y-3 p-5">
            <div className="skeleton h-5 w-40" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-10 w-full" />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
