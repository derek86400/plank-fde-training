import { connection } from "next/server";

import { getAppConfig } from "@/lib/config";

export async function GET() {
  await connection();
  const { env, commit, version, region } = getAppConfig();

  return Response.json({
    status: "ok",
    commit,
    env,
    version,
    region,
  });
}
