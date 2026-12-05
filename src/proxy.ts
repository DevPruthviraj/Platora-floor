import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate only: bounces staff pages to the login screen when there is no
 * session cookie. Real authorization happens in every /api/staff/* handler.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("pf_staff");
  if (!hasSession) {
    const url = new URL("/staff/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/staff/kitchen/:path*", "/staff/waiter/:path*", "/staff/manager/:path*", "/staff"],
};
