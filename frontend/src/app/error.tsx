"use client"

import Link from "next/link"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import BrandLogo from "@/components/layout/BrandLogo"

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <BrandLogo size="sm" hideSubtitle />
      <p className="mt-8 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
        Something went wrong
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
        Unexpected application error
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        An error interrupted this screen. You can retry safely or let us know if it keeps happening.
      </p>
      {error?.digest && (
        <p className="mt-4 rounded-md border border-border bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
          Ref: {error.digest}
        </p>
      )}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button size="sm" onClick={() => reset()} className="gap-1.5">
          <RotateCcw className="h-3.5 w-3.5" />
          Try again
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/contact?topic=bug">Contact support</Link>
        </Button>
      </div>
    </div>
  )
}
