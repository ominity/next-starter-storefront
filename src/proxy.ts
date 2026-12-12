import { ominityPreviewRedirect } from "@ominity/next/next";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Storefront previews: Ominity's "Preview" links open a page with `?ominityPreview=prv_…`. This sends them to the
 * draft route, which checks the token, turns on draft mode and comes back to the page without the token in the URL.
 */
export function proxy(request: NextRequest) {
  return ominityPreviewRedirect(request) ?? NextResponse.next();
}

export const config = {
  // Every page; not the API routes, Next's own files or static files.
  matcher: ["/((?!api/|_next/|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
