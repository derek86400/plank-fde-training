import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { findRequest } from "@/lib/requests";

export function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];

  if (!id || id === "new" || findRequest(id)) {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL("/request-not-found", request.url));
}

export const config = {
  matcher: "/requests/:id",
};
