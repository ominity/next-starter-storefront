import "server-only";

import { listOminitySocialProviders, redirectIfOminitySignedIn } from "@ominity/next/auth/server";
import type { OminitySocialProvider } from "@ominity/next/auth";
import { unstable_cache } from "next/cache";

import { config, ominityConfig } from "./config";

/** Throws when Ominity can't be reached, so a failure is not cached. */
const loadSocialProviders = unstable_cache(
  () => listOminitySocialProviders({ config: ominityConfig }),
  ["ominity-social-providers"],
  { revalidate: 300 },
);

/**
 * The channel's social sign-in providers, loaded on the server so the buttons render with the page. Cached for five
 * minutes; an empty list when Ominity can't be reached.
 */
export async function getSocialProviders(): Promise<ReadonlyArray<OminitySocialProvider>> {
  if (!config.publishableKey) return [];
  return loadSocialProviders().catch(() => []);
}

/**
 * Sends a signed-in visitor from the sign-in, signup and code pages to `returnTo` (a safe path outside the auth pages)
 * or the account page. `loginPath` is the localized login page; every auth page sits next to it.
 */
export async function redirectIfSignedIn(paths: { readonly login: string; readonly account: string }, returnTo: string | undefined): Promise<void> {
  await redirectIfOminitySignedIn({
    config: ominityConfig,
    returnTo,
    home: paths.account,
    authPathPrefix: paths.login.slice(0, paths.login.lastIndexOf("/") + 1),
  });
}
