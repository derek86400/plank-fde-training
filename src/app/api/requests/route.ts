import { createRequest, listRequests } from "@/lib/requests";

import {
  getRequestsResponseSchema,
  postRequestsResponseSchema,
  requestsRequestSchema,
} from "./types";

export async function GET() {
  const requests = getRequestsResponseSchema.parse(await listRequests());
  return Response.json(requests);
}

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

  const parsed = requestsRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ issues: parsed.error.issues }, { status: 400 });
  }

  const created = postRequestsResponseSchema.parse(
    await createRequest(parsed.data),
  );
  return Response.json(created, { status: 201 });
}
