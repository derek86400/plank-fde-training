import { connection } from "next/server";

import { getAppConfig } from "@/lib/config";

export async function GET() {
  await connection();
  const { env, version, region } = getAppConfig();

  return Response.json({
    status: "ok",
    commit: version,
    env,
    version,
    region,
  });
}
