# Troubleshooting

## Pages fail with 401 or "pk_not_configured"

Set `OMINITY_URL` and `OMINITY_PUBLISHABLE_KEY`; every page loads from the Channel API. The Dev Tool lists missing
settings.

## Browser requests fail with a CORS or origin error

The site's origin must be one of the channel's domains in Ominity (or an origin the publishable key allows). The
browser calls the Channel API directly for the catalog, cart, checkout, forms and tracking.

## Login/register returns 401 or 500

- verify `OMINITY_STOREFRONT_CLIENT_ID` (the channel's storefront client) and `OMINITY_SESSION_SECRET`
- verify the sign-in methods are enabled on the channel
- a failed hosted or social sign-in comes back on the login page with `?authError=<code>`

## Pages return 404 unexpectedly

- verify `OMINITY_LOCALE_SEGMENT_STRATEGY`
- verify route slugs in CMS data for configured locales
- check the paths in `src/locales/routes/*.json` for the starter's own pages

## Form submissions fail

- verify the Forms module is enabled and the form belongs to the channel
- verify reCAPTCHA settings on the form in Ominity

## Previews don't show drafts

Open the page from Ominity's "Preview" link (`?ominityPreview=prv_…`): `src/proxy.ts` sends it to `/api/draft`,
which checks the token and turns on draft mode.

## Sign-in requests return 403 `INVALID_ORIGIN`

`NEXT_PUBLIC_SITE_URL` must match the origin the site is opened on (including the port in development).

## A change in `../ominity-next` doesn't show up

The `file:` dependencies are copied on install (`install-links=true`). Run `pnpm build` in the package, then
`npm install` here again.
