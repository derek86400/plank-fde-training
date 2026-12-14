import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";

const highlights = [
  {
    title: "Health",
    body: "A live check that reports status and the safe deployment fields.",
  },
  {
    title: "Settings",
    body: "A read-only view of the environment, release, and region.",
  },
  {
    title: "Config",
    body: "One module reads the environment, so the rest of the app does not.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16 sm:px-10">
        <div className="flex max-w-xl flex-col gap-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            WorkBot
          </h1>
          <p className="text-muted-foreground text-base leading-7 sm:text-lg">
            WorkBot is an enterprise workflow platform: an AI assistant and
            workflow engine for operations, finance, and support teams.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {highlights.map((item) => (
            <li key={item.title} className="rounded-xl border p-4">
              <p className="font-medium">{item.title}</p>
              <p className="text-muted-foreground mt-1 text-sm leading-6">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/settings" className={buttonVariants()}>
            Settings
          </Link>
          <a
            href="/api/health"
            className={buttonVariants({ variant: "outline" })}
          >
            Health check
          </a>
        </div>
      </main>
    </div>
  );
}
