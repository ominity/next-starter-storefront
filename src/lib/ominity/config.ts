import type {
  CmsCanonicalRedirectPolicy,
  CmsLocaleSegmentStrategy,
  StringLinkStrategy,
} from "@ominity/next/cms";
import type { HomeLocaleRedirectMode } from "@ominity/next/next";
import type { OminityConfig } from "@ominity/next";

const env = process.env;

function flag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function oneOf<T extends string>(value: string | undefined, options: ReadonlyArray<T>, fallback: T): T {
  return options.includes(value as T) ? value as T : fallback;
}

function text(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

const nodeEnv = env.NODE_ENV ?? "development";

/** Everything the starter reads from the environment. See `.env.example`. */
export const config = {
  nodeEnv,
  siteUrl: env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** The Ominity installation (`https://shop.example.test`). */
  url: (text(env.OMINITY_URL) ?? text(env.NEXT_PUBLIC_OMINITY_URL) ?? "https://demo.ominity.com").replace(/\/+$/, ""),
  /** The channel's publishable key (`pk_…`): public, also used by the browser. */
  publishableKey: text(env.OMINITY_PUBLISHABLE_KEY) ?? text(env.NEXT_PUBLIC_OMINITY_PUBLISHABLE_KEY),
  /** The channel's secret key (no prefix), optional: server-side reads only. */
  secretKey: text(env.OMINITY_SECRET_KEY),
  /** The channel's storefront OAuth client (public, no secret). */
  storefrontClientId: text(env.OMINITY_STOREFRONT_CLIENT_ID),
  /** Encrypts the session cookie; at least 32 characters. */
  sessionSecret: text(env.OMINITY_SESSION_SECRET),
  localeSegmentStrategy: oneOf<CmsLocaleSegmentStrategy>(
    env.OMINITY_LOCALE_SEGMENT_STRATEGY,
    ["none", "language", "country-language"],
    "language",
  ),
  canonicalRedirectPolicy: oneOf<CmsCanonicalRedirectPolicy>(
    env.OMINITY_CANONICAL_REDIRECT_POLICY,
    ["if-not-canonical", "never"],
    "if-not-canonical",
  ),
  stringLinkStrategy: oneOf<StringLinkStrategy>(
    env.OMINITY_STRING_LINK_STRATEGY,
    ["localize-relative", "passthrough"],
    "localize-relative",
  ),
  homeLocaleRedirectMode: oneOf<HomeLocaleRedirectMode>(
    env.OMINITY_HOME_LOCALE_REDIRECT_MODE,
    ["off", "accept-language", "cookie-accept-language", "geo-cookie-accept-language"],
    "off",
  ),
  homeLocaleRedirectCookieName: text(env.OMINITY_HOME_LOCALE_REDIRECT_COOKIE_NAME) ?? "ominity_locale",
  homeLocaleRedirectSkipBots: flag(env.OMINITY_HOME_LOCALE_REDIRECT_SKIP_BOTS, true),
  trailingSlash: flag(env.OMINITY_TRAILING_SLASH, false),
  basePath: env.OMINITY_BASE_PATH ?? "",
  /** Shows checkout to visitors who are not signed in. The channel's own settings still decide in Ominity. */
  checkoutAllowGuest: flag(env.OMINITY_CHECKOUT_ALLOW_GUEST, true),
  trackingEnabled: flag(env.OMINITY_TRACKING_ENABLED, false),
  strictMissingComponents: flag(env.OMINITY_STRICT_COMPONENTS, true),
  debugLogs: flag(env.OMINITY_DEBUG_LOGS, false),
  devTool: flag(env.OMINITY_DEV_TOOL, nodeEnv !== "production"),
} as const;

/**
 * The settings `@ominity/next` uses on the server (route handlers, site support, server clients). Without a
 * publishable key the starter still builds; every Ominity call then fails until `OMINITY_PUBLISHABLE_KEY` is set (the
 * Dev Tool lists what is missing).
 */
export const ominityConfig: OminityConfig = {
  url: config.url,
  publishableKey: config.publishableKey ?? "pk_not_configured",
  ...(config.secretKey ? { secretKey: config.secretKey } : {}),
  ...(config.storefrontClientId ? { storefrontClientId: config.storefrontClientId } : {}),
  ...(config.sessionSecret ? { sessionSecret: config.sessionSecret } : {}),
};

/** What the browser gets: the installation and the publishable key, both public. */
export const ominityPublicConfig = { url: ominityConfig.url, publishableKey: ominityConfig.publishableKey } as const;
