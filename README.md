# Ominity Next Starter

A Next.js App Router starter for [`@ominity/next`](https://www.npmjs.com/package/@ominity/next) 3: CMS pages,
commerce, sign-in and customer accounts on Ominity's Channel API, through the TypeScript SDK as is.

- **The SDK directly.** Server components call `ominity(locale)`; client components use `useOminityPublicSdk()`
  (publishable key, straight to Ominity) or `useOminitySdk()` (the signed-in user, through `/api/ominity`). Both are
  the `ChannelClient` of `@ominity/api-typescript/channel` and use its types (`Product`, `Category`, `Cart`, `Order`,
  …). Nothing is wrapped.
- **One provider.** `src/components/providers.tsx` renders `OminityProvider`; components use the hooks from
  `@ominity/next/react` (`useAuth`, `useUser`, `useCustomer`, `useCart`, `useCheckout`, `useOrders`, …).
- **One route file for the API.** `src/app/api/[...ominity]/route.ts` serves what needs the server: sign-in
  (`/api/auth/*`), the proxy that adds the signed-in user's token (`/api/ominity/*`), storefront previews
  (`/api/draft`) and the dev tool. Public reads, the cart, checkout, forms and tracking go from the browser straight to
  the Channel API with the publishable key.
- **One page file.** `src/app/[[...path]]/page.tsx` resolves every URL to a CMS page, product, category or one of
  the starter's own pages, for every locale strategy, and renders it with that page's view from `src/app/[[...path]]/_views`
  (`cms`, `commerce`, `auth`, `account`).
- Tailwind CSS and shadcn-style UI components.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set at least `OMINITY_URL` and `OMINITY_PUBLISHABLE_KEY` (the channel's `pk_…` key), plus
`OMINITY_STOREFRONT_CLIENT_ID` and `OMINITY_SESSION_SECRET` for sign-in. Open [http://localhost:3000](http://localhost:3000).

> **Before `@ominity/next` 3.0 and the SDK 2.0 are published**, `package.json` installs them from the sibling checkouts
> (`file:../ominity-next`, `file:../ominity-api-typescript`, `file:../api-typescript-module-forms`). `.npmrc` sets
> `install-links=true`, so npm copies them instead of linking (one React). After changing one of them, build it
> (`pnpm build` there) and run `npm install` here again. Replace the `file:` entries (and the `overrides`) with
> `^3.0.0` / `^2.0.0` once they are on npm.

## Layout

```
src/
  app/
    [[...path]]/page.tsx        every page: resolves the URL, renders its view
    [[...path]]/_views/         what each kind of page renders, by domain: cms, commerce, auth, account
    api/[...ominity]/route.ts   every API route, from @ominity/next/routes
    layout.tsx, not-found.tsx, sitemap.ts
  proxy.ts                      sends Ominity preview links (?ominityPreview=) to the draft route
  lib/
    ominity/config.ts           environment, and the settings @ominity/next gets (ominityConfig)
    ominity/sdk.ts              ominity(locale): the server Channel API client (server-only)
    ominity/auth.ts             server-loaded social providers, signed-in redirect
    ominity/site.ts             channel, routing, link resolver
    ominity/routes.ts           the starter's own pages and their localized paths
    ominity/pages.ts            URL → page resolution
    ominity/registry.tsx        CMS component registry
  locales/routes/{lang}.json    localized paths: login (`auth/login`), cart, checkout, account, product (`p/{sku}-{slug}`), …
  locales/ui/{lang}.json        UI copy
  components/
    providers.tsx               one OminityProvider for auth, accounts, cart, wishlist, tracking, dev tool
    auth/, account/, commerce/  sign-in (password, email code, passkeys, social, hosted), account portal, cart → checkout → payment
    cms/, site/, ui/            CMS blocks, header, shadcn-style UI
```

## Using the SDK

In a server component:

```tsx
import { ominity } from "@/lib/ominity/sdk";

const products = await ominity(locale).commerce.products.list({ include: "offers", limit: 24 });
```

In a client component, as the signed-in user (through `/api/ominity`, which adds the token; the browser never sees
it):

```tsx
import { useOrders, useOminityCustomerSdkQuery } from "@ominity/next/react";

const orders = useOrders({ pageSize: 10 });

// Anything without a dedicated hook is the SDK itself:
const groups = useOminityCustomerSdkQuery(
  (sdk, { customerId, signal }) => sdk.commerce.customers.groups(customerId, { signal }),
);
```

See [`docs/architecture.md`](docs/architecture.md).

## Adding a page

1. Add its path to `src/locales/routes/{lang}.json`, e.g. `"returns": "account/returns"`.
2. Add its view to the domain file in `src/app/[[...path]]/_views` (`title`, optional `metadata`, `render`). The type check fails
   until every route has a view.

Remove a feature by deleting its route entries, its views and its components.

## Documentation

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/configuration.md`](docs/configuration.md)
- [`docs/routing.md`](docs/routing.md)
- [`docs/commerce.md`](docs/commerce.md)
- [`docs/auth.md`](docs/auth.md)
- [`docs/customer-accounts.md`](docs/customer-accounts.md)
- [`docs/component-registry.md`](docs/component-registry.md)
- [`docs/forms.md`](docs/forms.md)

## Scripts

- `npm run dev` · `npm run build` · `npm run start` · `npm run lint` · `npm run typecheck`

## Production checklist

- [ ] `@ominity/next`, `@ominity/api-typescript` and `@ominity/api-module-forms` from npm, not `file:` links
- [ ] `OMINITY_URL`, `OMINITY_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` (and the site's domain on the channel in Ominity)
- [ ] `OMINITY_STOREFRONT_CLIENT_ID` and a real `OMINITY_SESSION_SECRET`
- [ ] `OMINITY_LOCALE_SEGMENT_STRATEGY` and the paths in `src/locales/routes`
- [ ] `OMINITY_CHECKOUT_ALLOW_GUEST`, `OMINITY_TRACKING_ENABLED`
- [ ] `OMINITY_DEV_TOOL=false`
- [ ] Check canonical redirects and `/sitemap.xml`
