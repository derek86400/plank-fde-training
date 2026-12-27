import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { getAppConfig, type AppConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Settings | WorkBot",
  description: "The environment, release and region this WorkBot is running.",
};

const settings: {
  key: keyof AppConfig;
  label: string;
  description: string;
  source: string;
}[] = [
  {
    key: "env",
    label: "Environment",
    description: "Which copy of WorkBot this is.",
    source: "APP_ENV, then VERCEL_ENV, then NODE_ENV",
  },
  {
    key: "version",
    label: "Release",
    description: "The version or commit that is deployed.",
    source: "APP_VERSION, then the Vercel commit",
  },
  {
    key: "region",
    label: "Region",
    description: "Where the server that answered this request runs.",
    source: "Vercel, in VERCEL_REGION",
  },
];

async function SettingValue({ name }: { name: keyof AppConfig }) {
  // Read at request time, so the values describe the running server, not the build.
  await connection();
  return getAppConfig()[name];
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
          <p className="mt-3 max-w-xl text-lg leading-relaxed">
            What this deployment is running. To change the environment or
            release, set its variable and redeploy. Vercel sets the region.
          </p>
          <dl className="border-carbon divide-carbon mt-10 divide-y-2 border-2">
            {settings.map((setting) => (
              <div
                key={setting.key}
                className="grid gap-x-8 gap-y-3 p-5 sm:grid-cols-2 sm:items-center sm:p-6"
              >
                <dt>
                  <span className="font-heading block text-xl font-bold">
                    {setting.label}
                  </span>
                  <span className="mt-1 block">{setting.description}</span>
                </dt>
                <dd className="min-w-0">
                  <span className="bg-canary inline-block max-w-full rounded-sm px-3 py-1.5 font-mono text-lg font-medium break-words">
                    <Suspense fallback="Loading…">
                      <SettingValue name={setting.key} />
                    </Suspense>
                  </span>
                  <span className="mt-2 block text-sm">
                    Set by {setting.source}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6">
            The same values are available as JSON from the{" "}
            <a
              href="/api/health"
              className="font-medium underline underline-offset-4 hover:no-underline"
            >
              health check
            </a>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
