import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listRequests, STATUS_LABELS, type WorkRequest } from "@/lib/requests";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Requests",
  description: "Every request filed with WorkBot, newest first.",
};

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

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

function PriorityBadge({ priority }: { priority: WorkRequest["priority"] }) {
  return (
    <Badge variant={priority === "high" ? "destructive" : "outline"}>
      {label(priority)}
    </Badge>
  );
}

async function RequestList() {
  const requests = await listRequests();

  if (requests.length === 0) {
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
                {request.title}
              </TableCell>
              <TableCell>{label(request.team)}</TableCell>
              <TableCell>
                <PriorityBadge priority={request.priority} />
              </TableCell>
              <TableCell>
                <Badge>{STATUS_LABELS[request.status]}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function RequestsPage() {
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
            <RequestList />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
