import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="bg-carbon flex flex-1 items-center text-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
          <h1 className="font-heading max-w-2xl text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl">
            Workflows that know when to ask a person
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            WorkBot is an AI assistant and workflow engine for operations,
            finance and support teams. It is being built to do the routine steps
            of a job, then wait for your sign-off on the ones that matter.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/chat"
              className={cn(
                buttonVariants(),
                "bg-canary text-carbon-ink h-12 px-5 text-base hover:bg-white",
              )}
            >
              Chat
            </Link>
            <Link
              href="/admin/settings"
              className={cn(
                buttonVariants(),
                "bg-canary text-carbon-ink h-12 px-5 text-base hover:bg-white",
              )}
            >
              Settings
            </Link>
            <a
              href="/api/health"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "h-12 border-white/60 px-5 text-base hover:bg-white/10 hover:text-white",
              )}
            >
              Health check
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
