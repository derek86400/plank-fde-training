import { connection } from "next/server";

import { getAppConfig } from "@/lib/config";
import { query } from "@/lib/db";

export async function GET() {
  await connection();
  const { env, commit, version, region } = getAppConfig();

  try {
    await query("select 1");
  } catch {
    return Response.json(
      {
        status: "error",
        commit,
        env,
        version,
        region,
      },
      { status: 503 },
    );
  }

  return Response.json({
    status: "ok",
    commit,
    env,
    version,
    region,
  });
}
