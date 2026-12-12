import "server-only";

import type { ChannelClient } from "@ominity/api-typescript/channel";
import { normalizeLocaleCode, parseLocaleCode } from "@ominity/next/cms";
import { createOminityServerClient } from "@ominity/next/sdk/server";

import { config, ominityConfig } from "./config";
import { getDevToolHttpClient } from "./site";

/**
 * The Channel API for server components: the secret key when `OMINITY_SECRET_KEY` is set, else the publishable key.
 * Pass the page's locale to get translated content. Client components use `useOminityPublicSdk()` (or
 * `useOminitySdk()` for the signed-in user) from `@ominity/next/react`.
 *
 * ```ts
 * const products = await ominity(locale).commerce.products.list({ include: "offers", limit: 24 });
 * ```
 */
export function ominity(locale?: string): ChannelClient {
  const language = locale ? parseLocaleCode(normalizeLocaleCode(locale)).language : "";
  const httpClient = config.devTool ? getDevToolHttpClient("sdk") : undefined;
  return createOminityServerClient({
    config: ominityConfig,
    ...(language ? { language } : {}),
    ...(httpClient ? { httpClient } : {}),
  });
}
