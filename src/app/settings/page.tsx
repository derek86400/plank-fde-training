import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAppConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Settings | WorkBot",
  description: "The environment and commit this WorkBot is running.",
};

// Both read at request time, so they describe the running server, not the build.
async function EnvironmentBadge() {
  await connection();
  return (
    <Badge className="bg-canary text-carbon-ink h-7 px-3 text-sm">
      {getAppConfig().env}
    </Badge>
  );
}

async function Commit() {
  await connection();
  return <code className="font-mono text-base">{getAppConfig().commit}</code>;
}

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
          <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
            Settings
          </h1>
          <Card className="text-carbon-ink mt-8 max-w-xl text-base [--card-spacing:--spacing(6)]">
            <CardHeader>
              <CardTitle className="text-xl font-bold">
                <h2>This deployment</h2>
              </CardTitle>
              <CardDescription className="text-base">
                Read-only. The values come from the running server.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="divide-y border-t">
                <div className="flex min-h-14 items-center justify-between gap-4">
                  <dt>Environment</dt>
                  <dd>
                    <Suspense fallback="Loading…">
                      <EnvironmentBadge />
                    </Suspense>
                  </dd>
                </div>
                <div className="flex min-h-14 items-center justify-between gap-4">
                  <dt>Commit</dt>
                  <dd>
                    <Suspense fallback="Loading…">
                      <Commit />
                    </Suspense>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
