import { Button } from "@/components/ui/button";
import {
  STATUS_LABELS,
  STATUSES,
  type RequestStatus,
} from "@/lib/request-model";

import { changeStatus } from "./actions";

export function StatusButtons({
  id,
  current,
}: {
  id: string;
  current: RequestStatus;
}) {
  const others = STATUSES.filter((status) => status !== current);

  return (
    <form action={changeStatus.bind(null, id)} className="mt-10">
      <h2 className="font-heading text-lg font-bold">Change status</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {others.map((status) => (
          <Button
            key={status}
            type="submit"
            name="status"
            value={status}
            variant="outline"
            className="h-10 px-4"
          >
            Mark as {STATUS_LABELS[status]}
          </Button>
        ))}
      </div>
    </form>
  );
}
