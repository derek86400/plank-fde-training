import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Page not found | WorkBot" },
};

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="bg-carbon flex flex-1 items-center text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
          <h1 className="font-heading text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl">
            Page not found
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            There is nothing at this address. Check the link for a typo, or
            start again from the home page.
          </p>
          <Link
            href="/"
            className={cn(
              buttonVariants(),
              "bg-canary text-carbon-ink mt-9 h-12 px-5 text-base hover:bg-white",
            )}
          >
            Go to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
