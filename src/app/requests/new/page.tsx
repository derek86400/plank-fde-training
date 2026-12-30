import type { Metadata } from "next";

import { SiteHeader } from "@/components/site-header";
import { Track } from "@/lib/analytics";

import { RequestForm } from "./request-form";

export const metadata: Metadata = {
  title: "New request",
  description: "Describe what you need and which team should pick it up.",
};

export default function NewRequestPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
          <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
            New request
          </h1>
          <p className="text-muted-foreground mt-3 max-w-xl text-base">
            Describe what you need and which team should pick it up.
          </p>
          <Track path="/requests/new" />
          <div className="mt-8">
            <RequestForm />
          </div>
        </div>
      </main>
    </div>
  );
}
