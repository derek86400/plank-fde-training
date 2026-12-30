import { cookies } from "next/headers";
import { after } from "next/server";
import { Suspense } from "react";

import { getPosthogKey } from "@/lib/config";

const POSTHOG_CAPTURE_URL = "https://us.i.posthog.com/i/v0/e/";
const VISITOR_COOKIE = "visitor";

export type AnalyticsProperties = Record<
  string,
  string | number | boolean | null | undefined
>;

export async function track(
  event: string,
  properties: AnalyticsProperties = {},
): Promise<void> {
  const apiKey = getPosthogKey();
  if (!apiKey) {
    return;
  }

  const distinctId =
    (await cookies()).get(VISITOR_COOKIE)?.value ?? "anonymous";

  after(async () => {
    await fetch(POSTHOG_CAPTURE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        distinct_id: distinctId,
        properties,
      }),
    });
  });
}

type TrackProps = {
  // Route pattern of the page, e.g. "/requests/new". Never include user input.
  path: string;
};

async function TrackPageView({ path }: TrackProps) {
  await track("page_view", { path });
  return null;
}

export function Track({ path }: TrackProps) {
  return (
    <Suspense fallback={null}>
      <TrackPageView path={path} />
    </Suspense>
  );
}
