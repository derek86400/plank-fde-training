import { NextResponse, type NextRequest } from "next/server";

const VISITOR_COOKIE = "visitor";

export function proxy(request: NextRequest) {
  if (request.cookies.has(VISITOR_COOKIE)) {
    return NextResponse.next();
  }

  const visitorId = crypto.randomUUID();
  request.cookies.set(VISITOR_COOKIE, visitorId);

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });
  response.cookies.set({
    name: VISITOR_COOKIE,
    value: visitorId,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
  });

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|favicon.ico).*)"],
};
