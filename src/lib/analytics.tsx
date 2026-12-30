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

async function TrackPageView() {
  await track("page_view");
  return null;
}

export function Track() {
  return (
    <Suspense fallback={null}>
      <TrackPageView />
    </Suspense>
  );
}
