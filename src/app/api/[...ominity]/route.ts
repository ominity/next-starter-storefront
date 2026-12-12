import { createOminityRouteHandlers } from "@ominity/next/routes";

import { config, ominityConfig } from "@/lib/ominity/config";
import { routePath } from "@/lib/ominity/routes";
import { getChannel, getRouting, resolveRequestSdkLanguage } from "@/lib/ominity/site";

/** A starter page in the visitor's language (else the channel's default one). */
async function localePath(name: "account" | "login" | "mfa", request: Request): Promise<string> {
  const [channel, routing, language] = await Promise.all([getChannel(), getRouting(), resolveRequestSdkLanguage(request)]);
  return routePath(name, language ?? channel.defaultLocale, routing);
}

/**
 * Every server route the package's browser features use: the sign-in flows (`/api/auth/*`), the proxy that adds the
 * signed-in user's token (`/api/ominity/*` → the Channel API), storefront previews (`/api/draft`) and the dev tool.
 * Public reads, the cart, checkout, forms and tracking go from the browser straight to the Channel API.
 */
export const { GET, POST, PATCH, PUT, DELETE } = createOminityRouteHandlers({
  config: ominityConfig,
  siteUrl: config.siteUrl,
  devTool: config.devTool,
  auth: {
    /** Where hosted and social sign-in land without a `returnTo`. */
    afterSignInPath: (request) => localePath("account", request),
    /** Where a failed hosted or social sign-in lands, with `?authError=<code>`. */
    signInPath: (request) => localePath("login", request),
    /** Where a hosted or social sign-in that still needs the second step lands. */
    mfaPath: (request) => localePath("mfa", request),
  },
});
