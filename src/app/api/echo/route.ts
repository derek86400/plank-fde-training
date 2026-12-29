import { echoMessage } from "@/lib/echo";

import { echoRequestSchema, echoResponseSchema } from "./types";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { issues: [{ message: "Request body must be JSON." }] },
      { status: 400 },
    );
  }

  const parsed = echoRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ issues: parsed.error.issues }, { status: 400 });
  }

  const echoed = echoResponseSchema.parse(echoMessage(parsed.data));
  return Response.json(echoed);
}
