# Architecture

The starter keeps as little of its own code as possible: the Ominity TypeScript SDK is the data layer and
`@ominity/next` provides routing, auth, cart, accounts and rendering. Projects change components, not plumbing.

## Data: the SDK as is

- **Server components** call `ominity(locale)` from `src/lib/ominity/sdk.ts`, a `ChannelClient` for the page's
  language (the secret key when `OMINITY_SECRET_KEY` is set, else the publishable key). It is `server-only`.
- **Client components** use the hooks from `@ominity/next/react`: `useAuth`, `useUser`, `useCustomer`, `useCart`,
  `useCheckout`, `useWishlist`, `useOrders`, `useInvoices`, `useSubscriptions`, `useAddresses`, `useCustomerTeam`, and
  the SDK itself through `useOminityPublicSdk`, `useOminitySdk`, `useOminitySdkQuery`, `useOminityCustomerSdkQuery`,
  …. Public reads, the cart, checkout, forms and tracking call the Channel API straight from the browser with the
  publishable key. The account hooks call `/api/ominity`, which adds the signed-in user's access token from the
  encrypted session cookie; the tokens never reach the browser.
- Components take and render the Channel API types (`Product`, `Category`, `Cart`, `Order`, `Page<Product>`) from
  `@ominity/api-typescript/channel` as they are.

## Routes

- `src/app/api/[...ominity]/route.ts` exports `createOminityRouteHandlers(config)` from `@ominity/next/routes`. It
  serves `/api/auth/*` (sign-in flows and the session), `/api/ominity/*` (the signed-in user's proxy),
  `/api/draft` (storefront previews) and `/api/dev-tool/requests`.
- `src/proxy.ts` sends Ominity's preview links (`?ominityPreview=prv_…`) to `/api/draft`.
- `src/app/[[...path]]/page.tsx` renders every page. `resolvePage` (`src/lib/ominity/pages.ts`):
  1. reads the locale prefix of the configured strategy;
  2. matches the rest against `src/locales/routes/{lang}.json`: fixed pages (cart, login, …), `product` and
     `category`;
  3. loads a product (by SKU) or category through the SDK, or otherwise the CMS page;
  4. returns the canonical path and the page in every channel language (hreflang and the language switcher);
     a non-canonical URL redirects.
- The page then renders the view for that kind of page from `src/app/[[...path]]/_views` (`cms.tsx`, `commerce.tsx`, `auth.tsx`,
  `account.tsx`). A view has a `title` (or its own `metadata`) and a `render({ page, paths, param, … })`; the page adds
  the canonical and language alternates, the header and the layout. Pages without their own metadata are `noindex`
  unless the view sets `indexed`.

CMS pages are generated at build time (`generateStaticParams`); other pages render on first request and revalidate
every 5 minutes.

## Rendering

- `src/lib/ominity/registry.tsx` maps CMS component keys to `src/components/cms`.
- `SiteHeader` is rendered by the page, so it knows the locale, the localized paths and the page's alternates.
- `src/components/providers.tsx` renders one `OminityProvider` from `@ominity/next/react`: the browser SDK, auth,
  customer accounts, cart, wishlist, tracking (`OMINITY_TRACKING_ENABLED`) and the dev tool provider
  (`OMINITY_DEV_TOOL`). `src/app/layout.tsx` renders it and the `OminityDevTool` bar.
