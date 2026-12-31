import Link from "next/link"
import { ArrowLeft, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PublicLayout } from "@/components/layout/PublicLayout"

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
        <p className="font-mono text-6xl font-semibold tracking-tight text-foreground tabular sm:text-7xl">
          404
        </p>
        <div className="my-6 h-px w-16 bg-border" />
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist, was moved, or requires a different workspace URL.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/">
              <Home className="h-3.5 w-3.5" />
              Back to home
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/login">
              <ArrowLeft className="h-3.5 w-3.5" />
              Go to sign in
            </Link>
          </Button>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground">
          <Link href="/support" className="hover:text-foreground">Support & FAQ</Link>
          <Link href="/contact" className="hover:text-foreground">Contact</Link>
          <Link href="/about" className="hover:text-foreground">About</Link>
        </div>
      </div>
    </PublicLayout>
  )
}
