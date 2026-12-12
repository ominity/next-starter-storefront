# Configuration

Everything is read once in `src/lib/ominity/config.ts`. See `.env.example`.

## Ominity

| Variable | Purpose | Default |
|---|---|---|
| `OMINITY_URL` | The Ominity installation; the Channel API is `{OMINITY_URL}/api/channel/v1` | `https://demo.ominity.com` |
| `OMINITY_PUBLISHABLE_KEY` | The channel's publishable key (`pk_…`). Public: the browser uses it too | _(empty)_ |
| `OMINITY_SECRET_KEY` | Optional secret key (no prefix) of the same channel, for server-side reads only | _(empty)_ |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL; also the origin the auth routes check requests against | `http://localhost:3000` |

`GET channel` is the source of truth for the channel's languages, countries, currencies and defaults. The site's
domain must be one of the channel's domains in Ominity (browsers call the Channel API from it, and passkeys and
sign-in redirects are tied to it).

## Sign-in

| Variable | Purpose | Default |
|---|---|---|
| `OMINITY_STOREFRONT_CLIENT_ID` | The channel's storefront OAuth client (public, no secret) | _(empty)_ |
| `OMINITY_SESSION_SECRET` | Encrypts the session cookie that holds the tokens (min. 32 characters) | _(empty)_ |
| `OMINITY_CHECKOUT_ALLOW_GUEST` | Show checkout to visitors who are not signed in (the channel's settings decide in Ominity) | `true` |

Cookie names and lifetimes use the `@ominity/next` defaults; pass them to `createOminityRouteHandlers` in
`src/app/api/[...ominity]/route.ts` to change them.

## Routing

| Variable | Values | Default |
|---|---|---|
| `OMINITY_LOCALE_SEGMENT_STRATEGY` | `none`, `language`, `country-language` | `language` |
| `OMINITY_CANONICAL_REDIRECT_POLICY` | `if-not-canonical`, `never` | `if-not-canonical` |
| `OMINITY_STRING_LINK_STRATEGY` | `localize-relative`, `passthrough` | `localize-relative` |
| `OMINITY_HOME_LOCALE_REDIRECT_MODE` | `off`, `accept-language`, `cookie-accept-language`, `geo-cookie-accept-language` | `off` |
| `OMINITY_HOME_LOCALE_REDIRECT_COOKIE_NAME` | Cookie with the chosen locale | `ominity_locale` |
| `OMINITY_HOME_LOCALE_REDIRECT_SKIP_BOTS` | Don't redirect crawlers | `true` |
| `OMINITY_TRAILING_SLASH` | `true`/`false` | `false` |
| `OMINITY_BASE_PATH` | Optional base path | _(empty)_ |

## Site

| Variable | Purpose | Default |
|---|---|---|
| `OMINITY_TRACKING_ENABLED` | Send visitor events to the Channel API | `false` |
| `OMINITY_DEBUG_LOGS` | SDK debug logging | `false` |
| `OMINITY_DEV_TOOL` | Show the Ominity Dev Tool | `true` outside production |
| `OMINITY_STRICT_COMPONENTS` | Throw on CMS components without a renderer | `true` |

reCAPTCHA is configured in Ominity and delivered through the form field options; its secret stays in Ominity.
