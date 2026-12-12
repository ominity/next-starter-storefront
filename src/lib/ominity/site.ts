import {
  createRoutingConfig,
  normalizeLocaleCode,
  parseLocaleCode,
  type CmsRouteLinkResolver,
  type CmsRouteObject,
} from "@ominity/next/cms";
import type { RouteRef } from "@ominity/api-typescript/channel";
import { createOminitySiteSupport } from "@ominity/next/next";

import { config, ominityConfig } from "./config";
import { routePath, type RouteName } from "./routes";

/** Product and category links follow the starter's localized templates; the link resolver adds the locale prefix. */
function templateResolver(name: RouteName): CmsRouteLinkResolver {
  return ({ route, locale }) => {
    const slug = route.parameters.slug;
    const segments = (Array.isArray(slug) ? slug : String(slug ?? "").split("/")).map(String).filter(Boolean);
    const routing = createRoutingConfig({ defaultLocale: locale, locales: [], localeSegmentStrategy: "none" });
    return routePath(name, locale, routing, name === "product"
      ? { sku: String(route.parameters.sku ?? ""), slug: segments.join("-") }
      : { slug: segments });
  };
}

const site = createOminitySiteSupport({
  getConfig: () => ({
    url: ominityConfig.url,
    publishableKey: ominityConfig.publishableKey,
    ...(ominityConfig.secretKey ? { secretKey: ominityConfig.secretKey } : {}),
    debugLogs: config.debugLogs,
    devTool: config.devTool,
    localeSegmentStrategy: config.localeSegmentStrategy,
    canonicalRedirectPolicy: config.canonicalRedirectPolicy,
    stringLinkStrategy: config.stringLinkStrategy,
    trailingSlash: config.trailingSlash,
    basePath: config.basePath,
    homeLocaleRedirectCookieName: config.homeLocaleRedirectCookieName,
  }),
  routeResolvers: {
    product: templateResolver("product"),
    category: templateResolver("category"),
  },
});

export const cmsLinkResolver = site.cmsLinkResolver;
export const getCmsClient = site.getCmsClient;
export const getCmsRoutes = site.getCmsRoutes;
/** Routing for the current channel's languages and the configured locale strategy. */
export const getRouting = site.getChannelAwareCmsRouting;
/** Languages, countries and currencies of the current channel. */
export const getChannel = site.getChannelContext;
export const getDevToolChannelInfo = site.getDevToolChannelInfo;
export const getDevToolHttpClient = site.getDevToolHttpClient;
export const resolveRequestSdkLanguage = site.resolveRequestSdkLanguage;
export const resolveRequestCountry = site.resolveRequestCountry;

/**
 * The route of an entity for a language (its `routes`, keyed by language code), or the first one when it has none for
 * it.
 */
export function routeFor<T extends { readonly locale: string }>(routes: Readonly<Record<string, T>> | undefined, locale: string): T | undefined {
  const list = Object.values(routes ?? {});
  const language = parseLocaleCode(normalizeLocaleCode(locale)).language;
  return list.find((route) => parseLocaleCode(normalizeLocaleCode(route.locale)).language === language) ?? list[0];
}

/** The localized URL of anything with SDK `routes`, such as a `Product` or `Category`; null when it has no route. */
export function linkTo(entity: { readonly routes?: Readonly<Record<string, RouteRef>> | undefined }, locale: string): string | null {
  const route = routeFor(entity.routes, locale);
  try {
    return route ? cmsLinkResolver.resolve(route as CmsRouteObject, { locale }).href : null;
  } catch {
    return null;
  }
}
