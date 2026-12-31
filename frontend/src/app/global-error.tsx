"use client"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "48px 24px", textAlign: "center", background: "#fafafa", color: "#111318" }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>GoalForge AI encountered a critical error</h1>
        <p style={{ color: "#52525b", fontSize: 14, maxWidth: 420, margin: "12px auto 24px" }}>
          Please refresh the page or try again in a moment.
        </p>
        <button
          onClick={() => reset()}
          style={{ padding: "8px 18px", borderRadius: 6, border: "none", background: "#4f46e5", color: "#fff", cursor: "pointer", fontSize: 14 }}
        >
          Reload
        </button>
      </body>
    </html>
  )
}
