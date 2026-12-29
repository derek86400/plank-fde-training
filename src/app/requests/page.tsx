import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { RequestFilterLinks } from "@/components/request-filter-links";
import {
  PriorityBadge,
  StatusBadge,
  TeamBadge,
} from "@/components/request-badges";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  filterRequests,
  parseRequestFilters,
  type RequestFilters,
} from "@/lib/request-filters";
import { listRequests } from "@/lib/requests";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Requests",
  description: "Every request filed with WorkBot, newest first.",
};

function NewRequestButton() {
  return (
    <Link
      href="/requests/new"
      className={cn(buttonVariants(), "h-10 px-4 text-sm")}
    >
      New request
    </Link>
  );
}

function NoMatches() {
  return (
    <div className="mt-8 rounded-xl border px-6 py-12 text-center">
      <h2 className="font-heading text-xl font-bold">No matching requests</h2>
      <p className="text-muted-foreground mt-2">
        No requests match these filters.
      </p>
      <div className="mt-6 flex justify-center">
        <Link
          href="/requests"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-10 px-4 text-sm",
          )}
        >
          Show all requests
        </Link>
      </div>
    </div>
  );
}

async function RequestList({ filters }: { filters: RequestFilters }) {
  const allRequests = await listRequests();
  const requests = filterRequests(allRequests, filters);

  if (allRequests.length === 0) {
    return (
      <div className="mt-8 rounded-xl border px-6 py-12 text-center">
        <h2 className="font-heading text-xl font-bold">No requests yet</h2>
        <p className="text-muted-foreground mt-2">
          File a request and a team can pick it up.
        </p>
        <div className="mt-6 flex justify-center">
          <NewRequestButton />
        </div>
      </div>
    );
  }

  if (requests.length === 0) {
    return <NoMatches />;
  }

  return (
    <div className="mt-8">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Request</TableHead>
            <TableHead>Team</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell className="font-medium whitespace-normal">
                <Link
                  href={`/requests/${encodeURIComponent(request.id)}`}
                  className="underline-offset-4 hover:underline"
                >
                  {request.title}
                </Link>
              </TableCell>
              <TableCell>
                <TeamBadge team={request.team} />
              </TableCell>
              <TableCell>
                <PriorityBadge priority={request.priority} />
              </TableCell>
              <TableCell>
                <StatusBadge status={request.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

async function FilteredRequests({
  searchParams,
}: {
  searchParams: PageProps<"/requests">["searchParams"];
}) {
  const filters = parseRequestFilters(await searchParams);

  return (
    <>
      <RequestFilterLinks filters={filters} />
      <RequestList filters={filters} />
    </>
  );
}

export default function RequestsPage({ searchParams }: PageProps<"/requests">) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
              Requests
            </h1>
            <NewRequestButton />
          </div>
          <Suspense
            fallback={
              <p className="text-muted-foreground mt-8">Loading requests…</p>
            }
          >
            <FilteredRequests searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
