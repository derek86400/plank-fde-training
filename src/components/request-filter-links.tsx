import Link from "next/link";

import { requestsHref, type RequestFilters } from "@/lib/request-filters";
import { STATUS_LABELS, STATUSES, TEAMS } from "@/lib/request-model";
import { cn } from "@/lib/utils";

const TEAM_LABELS = {
  operations: "Operations",
  support: "Support",
  finance: "Finance",
} as const;

type FilterOption = { label: string; href: string; active: boolean };

function FilterRow({
  label,
  options,
}: {
  label: string;
  options: FilterOption[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground w-14 text-xs font-medium tracking-wider uppercase">
        {label}
      </span>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.href}>
            <Link
              href={option.href}
              aria-current={option.active ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center rounded-full border px-3 text-sm",
                option.active
                  ? "bg-carbon-ink border-carbon-ink font-medium text-white"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-carbon-ink",
              )}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RequestFilterLinks({ filters }: { filters: RequestFilters }) {
  const teamOptions: FilterOption[] = [
    {
      label: "All",
      href: requestsHref({ ...filters, team: undefined }),
      active: filters.team === undefined,
    },
    ...TEAMS.map((team) => ({
      label: TEAM_LABELS[team],
      href: requestsHref({ ...filters, team }),
      active: filters.team === team,
    })),
  ];

  const statusOptions: FilterOption[] = [
    {
      label: "All",
      href: requestsHref({ ...filters, status: undefined }),
      active: filters.status === undefined,
    },
    ...STATUSES.map((status) => ({
      label: STATUS_LABELS[status],
      href: requestsHref({ ...filters, status }),
      active: filters.status === status,
    })),
  ];

  return (
    <nav aria-label="Filter requests" className="mt-8 flex flex-col gap-3">
      <FilterRow label="Team" options={teamOptions} />
      <FilterRow label="Status" options={statusOptions} />
    </nav>
  );
}
