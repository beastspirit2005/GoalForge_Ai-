"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

type BrandLogoProps = {
  size?: "sm" | "md" | "lg"
  hideSubtitle?: boolean
  collapsed?: boolean
  variant?: "badge" | "full"
  className?: string
}

export default function BrandLogo({
  size = "md",
  hideSubtitle = false,
  collapsed = false,
  variant = "badge",
  className = "",
}: BrandLogoProps) {
  const isSm = size === "sm"
  const isLg = size === "lg"

  if (variant === "full") {
    const fullWidth = isSm ? 120 : isLg ? 220 : 160
    return (
      <div className={cn("relative shrink-0 select-none", className)}>
        <Image
          src="/logo-full.png"
          alt="GoalForge AI — People · Plans · Progress"
          width={fullWidth}
          height={fullWidth}
          className="object-contain"
          priority
        />
      </div>
    )
  }

  const iconBox = isSm
    ? "h-7 w-7 rounded-md"
    : isLg
      ? "h-11 w-11 rounded-xl"
      : "h-8 w-8 rounded-lg"

  const wordmarkClass = isSm
    ? "text-[15px]"
    : isLg
      ? "text-2xl"
      : "text-[17px]"

  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden border border-border bg-zinc-950",
          iconBox
        )}
      >
        <Image
          src="/icon.png"
          alt="GoalForge AI"
          fill
          className="object-contain p-0.5"
          priority
        />
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <div className={cn("font-brand flex items-baseline gap-1 font-bold tracking-tight", wordmarkClass)}>
            <span className="text-foreground">GoalForge</span>
            <span className="font-semibold text-primary">AI</span>
          </div>
          {!hideSubtitle && (
            <p className="mt-1 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              People · Plans · Progress
            </p>
          )}
        </div>
      )}
    </div>
  )
}
