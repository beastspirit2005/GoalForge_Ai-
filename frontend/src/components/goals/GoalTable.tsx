import GoalStatusBadge from "@/components/goals/GoalStatusBadge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Goal } from "@/lib/demo-data"

type Props = {
  goals: Goal[]
}

export default function GoalTable({ goals }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-border">
          <TableHead className="text-muted-foreground">Goal</TableHead>
          <TableHead className="text-muted-foreground">Owner</TableHead>
          <TableHead className="text-muted-foreground">Progress</TableHead>
          <TableHead className="text-muted-foreground">Status</TableHead>
          <TableHead className="text-muted-foreground">Deadline</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {goals.map((goal) => (
          <TableRow key={goal.id} className="border-border hover:bg-accent/40">
            <TableCell className="font-medium text-foreground">{goal.title}</TableCell>
            <TableCell className="text-muted-foreground">{goal.owner}</TableCell>
            <TableCell className="font-mono text-foreground tabular">{goal.progress}%</TableCell>
            <TableCell>
              <GoalStatusBadge status={goal.status} />
            </TableCell>
            <TableCell className="text-muted-foreground">{goal.deadline}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
