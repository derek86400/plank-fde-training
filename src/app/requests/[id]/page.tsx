import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  PriorityBadge,
  StatusBadge,
  TeamBadge,
} from "@/components/request-badges";
import { SiteHeader } from "@/components/site-header";
import { track } from "@/lib/analytics";
import { getRequest } from "@/lib/requests";

import { StatusButtons } from "./status-buttons";

export const metadata: Metadata = {
  title: "Request",
  description: "A request filed with WorkBot.",
};

const createdFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
  timeStyle: "long",
  timeZone: "UTC",
});

async function RequestDetail({ id }: { id: string }) {
  const request = await getRequest(id);

  if (!request) {
    notFound();
  }

  await track("request_viewed", {
    requestId: request.id,
    team: request.team,
  });

  return (
    <article>
      <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight break-words">
        {request.title}
      </h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <TeamBadge team={request.team} />
        <PriorityBadge priority={request.priority} />
        <StatusBadge status={request.status} />
      </div>
      <p className="text-muted-foreground mt-4 text-sm">
        Created{" "}
        <time dateTime={request.createdAt}>
          {createdFormat.format(new Date(request.createdAt))}
        </time>
      </p>
      <p className="mt-8 max-w-3xl text-lg leading-relaxed break-words whitespace-pre-wrap">
        {request.details}
      </p>
      <StatusButtons id={request.id} current={request.status} />
    </article>
  );
}

export default function RequestPage({ params }: PageProps<"/requests/[id]">) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
          <Link
            href="/requests"
            className="text-sm underline-offset-4 hover:underline"
          >
            All requests
          </Link>
          <div className="mt-6">
            <Suspense
              fallback={
                <p className="text-muted-foreground">Loading request…</p>
              }
            >
              {params.then(({ id }) => (
                <RequestDetail id={id} />
              ))}
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
