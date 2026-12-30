"use client";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="bg-carbon flex flex-1 items-center text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
          <h1 className="font-heading text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl">
            Something went wrong
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            WorkBot could not finish this page. Try again, or start again from
            the home page.
          </p>
          <Button
            type="button"
            onClick={() => retry()}
            className="bg-canary text-carbon-ink mt-9 h-12 px-5 text-base hover:bg-white"
          >
            Try again
          </Button>
        </div>
      </main>
    </div>
  );
}
