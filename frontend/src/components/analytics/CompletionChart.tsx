import { departmentProgress } from "@/lib/demo-data"

const barColors = [
  "bg-primary",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-indigo-400",
]

export default function CompletionChart() {
  return (
    <div className="space-y-4">
      {departmentProgress.map((item, i) => (
        <div key={item.name}>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">{item.name}</span>
            <span className="font-mono text-muted-foreground tabular">
              {item.progress}% · {item.goals} goals
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-1.5 rounded-full ${barColors[i % barColors.length]}`}
              style={{ width: `${item.progress}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
