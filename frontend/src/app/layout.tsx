import type { Metadata } from "next"
import { Geist, Geist_Mono, Outfit } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import { LocalStoragePolyfill } from "@/components/LocalStoragePolyfill"
import { ErrorBoundary } from "@/components/ui/ErrorBoundary"
import { MotionProvider } from "@/components/motion/MotionProvider"
import { RouteProgressBar } from "@/components/loading/RouteProgressBar"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

const outfitBrand = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
})

export const metadata: Metadata = {
  title: "GoalForge AI — People · Plans · Progress",
  description:
    "AI-powered goal planning, organizational alignment, and workforce performance intelligence.",
  icons: {
    icon: [
      { url: "/icon.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${outfitBrand.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        <LocalStoragePolyfill />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <MotionProvider>
            <RouteProgressBar />
            <ErrorBoundary>{children}</ErrorBoundary>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
