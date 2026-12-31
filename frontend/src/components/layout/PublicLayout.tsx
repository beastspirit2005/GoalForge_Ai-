import Link from "next/link"
import BrandLogo from "@/components/layout/BrandLogo"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { Button } from "@/components/ui/button"
import { PageTransition } from "@/components/motion/primitives"

const NAV_LINKS = [
  { label: "About", href: "/about" },
  { label: "Support", href: "/support" },
  { label: "Security", href: "/security" },
  { label: "Contact", href: "/contact" },
]

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" hideSubtitle />
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <PageTransition>{children}</PageTransition>
      </main>

      <footer className="border-t border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo size="sm" hideSubtitle />
            <p className="text-xs leading-relaxed text-muted-foreground">
              AI-powered OKRs, alignment cascades, and workforce performance intelligence.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-foreground">Product</p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><Link href="/" className="hover:text-foreground">Home</Link></li>
              <li><Link href="/security" className="hover:text-foreground">Security</Link></li>
              <li><Link href="/login" className="hover:text-foreground">Sign in</Link></li>
              <li><Link href="/signup" className="hover:text-foreground">Create account</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-foreground">Company & Support</p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About</Link></li>
              <li><Link href="/support" className="hover:text-foreground">Help & FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">Contact</Link></li>
              <li><Link href="/contact?topic=bug" className="hover:text-foreground">Report a bug</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-foreground">Legal & Links</p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
              <li>
                <a
                  href="https://github.com/beastspirit2005/GoalForge_Ai-"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href="https://hub.docker.com/r/1065925/goalforge-frontend"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  Docker Hub
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] text-muted-foreground sm:flex-row sm:px-6">
            <span>© {new Date().getFullYear()} GoalForge AI. All rights reserved.</span>
            <span>Built by Harshit Sharma</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
