import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type WorkRequest } from "@/lib/request-model";

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function TeamBadge({ team }: { team: WorkRequest["team"] }) {
  return <Badge variant="secondary">{label(team)}</Badge>;
}

export function PriorityBadge({
  priority,
}: {
  priority: WorkRequest["priority"];
}) {
  return (
    <Badge variant={priority === "high" ? "destructive" : "outline"}>
      {label(priority)}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: WorkRequest["status"] }) {
  return <Badge>{STATUS_LABELS[status]}</Badge>;
}
