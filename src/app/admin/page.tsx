import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { STATUS_LABELS, STATUSES, type WorkRequest } from "@/lib/request-model";
import { countRequestsByStatus, listRequests } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Overview",
  description: "A summary of requests filed with WorkBot.",
};

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function PriorityBadge({ priority }: { priority: WorkRequest["priority"] }) {
  return (
    <Badge variant={priority === "high" ? "destructive" : "outline"}>
      {label(priority)}
    </Badge>
  );
}

async function Overview() {
  const requests = await listRequests();
  const counts = countRequestsByStatus(requests);
  const latest = requests.slice(0, 5);

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {STATUSES.map((status) => (
          <Card key={status}>
            <CardHeader>
              <CardDescription>{STATUS_LABELS[status]}</CardDescription>
              <CardTitle className="font-heading text-4xl leading-none font-bold">
                {counts[status]}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-heading text-xl font-bold">Latest requests</h2>
          <Link
            href="/requests"
            className="text-sm underline-offset-4 hover:underline"
          >
            All requests
          </Link>
        </div>
        {latest.length === 0 ? (
          <div className="mt-6 rounded-xl border px-6 py-12 text-center">
            <h3 className="font-heading text-xl font-bold">No requests yet</h3>
            <p className="text-muted-foreground mt-2">
              File a request and a team can pick it up.
            </p>
          </div>
        ) : (
          <div className="mt-6">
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
                {latest.map((request) => (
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
        )}
      </div>
    </>
  );
}

export default function AdminOverviewPage() {
  return (
    <>
      <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
        Overview
      </h1>
      <Suspense
        fallback={
          <p className="text-muted-foreground mt-8">Loading overview…</p>
        }
      >
        <Overview />
      </Suspense>
    </>
  );
}
