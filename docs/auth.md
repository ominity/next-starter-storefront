# Auth

Sign-in, MFA and the user's own settings come from `@ominity/next`: the routes keep the tokens on the server (in an
encrypted HttpOnly cookie), and the pages in `src/components/auth` and `src/components/account` use `useAuth`,
`useUser` and `useSignIns` from `@ominity/next/react`. The user is the Channel API `Account`; the starter defines no
auth types.

## Pages

Paths come from `src/locales/routes/{lang}.json` and follow the locale strategy:

| Key | Default | Component |
|---|---|---|
| `login` | `auth/login` | `AuthLoginPage`: password, a code by email, passkeys, social providers (`social-login-options.tsx`) and a link to the hosted sign-in page |
| `register` | `auth/register` | `AuthRegisterPage`: a password (with a strength bar) or a code by email |
| `mfa` | `auth/mfa` | `AuthMfaPage`: the second step of a sign-in |
| `verify` | `auth/verify` | `AuthVerifyEmailCodePage`: the 6-digit code from a sign-in or sign-up email |
| `forgotPassword` | `auth/forgot-password` | `AuthForgotPasswordPage` |
| `resetPassword` | `auth/reset-password` | `AuthResetPasswordPage` (reads `token` and `uid` from the link) |
| `account` | `account` | `AuthAccountPage`: customer account dashboard and `AccountSecurity` |

Login, register, MFA, the code page, the cart and invitations pass `returnTo` along, so a shopper lands back where they started. Every
redirect from it goes through `safeReturnTo` from `@ominity/next/react`, so it can't send anyone to another site.
The login, register, MFA and code pages send visitors who are already signed in to `returnTo` or the account page
(`redirectIfSignedIn` in `src/lib/ominity/auth.ts`, on `redirectIfOminitySignedIn`).

## Routes

`src/app/api/[...ominity]/route.ts` serves `/api/auth/*` through `createOminityRouteHandlers`: password sign-in,
sign-up, email-code and passkey sign-in, MFA, the session (`me`, refresh), sign-out, password reset, social and
hosted sign-in. The browser calls only these same-origin routes for anything that creates a session; the routes call
the Channel API with the storefront client (`OMINITY_STOREFRONT_CLIENT_ID`) and keep the tokens in the session cookie.

Hosted and social sign-in come back to pages in the visitor's language:

```ts
auth: {
  afterSignInPath: (request) => localePath("account", request), // without returnTo
  signInPath: (request) => localePath("login", request),        // on failure, with ?authError=<code>
  mfaPath: (request) => localePath("mfa", request),             // when the second factor is still needed
},
```

`OminityProvider` in `src/components/providers.tsx` holds the auth state for every page.

## Sign-in and MFA

`AuthLoginPage` calls `auth.signIn({ email, password })`. For a user with MFA the result is `mfa_required` and the
page continues to `auth/mfa`; for an account that hasn't confirmed its email it is `verification_required` (Ominity
emailed a code) and the page continues to `auth/verify`:

```tsx
const result = await auth.signIn({ email, password });
router.replace(result.status === "mfa_required" ? `${paths.mfa}?returnTo=…` : returnTo);
```

`AuthMfaPage` offers the methods in `auth.mfaMethods` (strings such as `authenticator`, `email`, `sms`) plus a
recovery code, sends email and SMS codes with `auth.sendMfaCode(method)` and completes the sign-in with
`auth.verifyMfa(method, code)` or `auth.verifyRecoveryCode(code)`. Until then the server treats the browser as
signed out. "Cancel and sign out" calls `auth.signOut()`.

## Codes by email

"Email me a code" on the login page and "No password: email me a code" on the register page call
`auth.sendEmailCode(email, { redirectUrl })` (the localized `verify` page). Ominity answers the same for every email: a sign-in code for an existing account, a
signup code for a new one (entering it creates the account, with empty names to fill in on the account page). The
email and when a new code may be sent wait in sessionStorage (`src/components/auth/email-code.ts`), never in the URL.

A password sign-up (`auth.register({ …, redirectUrl })`) signs in straight away when the channel needs no
verification; otherwise it answers `verification_required`. The verification email holds a code and a link to the
`verify` page with the code in the fragment, like a sign-in code: entering it confirms the address and signs the user
in. An address that already had an account gets a sign-in code instead, and the page looks the same.

`AuthVerifyEmailCodePage` signs in with `auth.verifyEmailCode({ email, code })`. The email's link points to the
`redirectUrl` the page sent (the `verify` page) with `#email=…&code=…`; the page reads that with `readEmailCodeLink()` and fills the code in, but the user
confirms it, because mail scanners open links. The wait before a new code (a minute, growing to fifteen) shows in
words through `useResendCountdown`.

Needs in Ominity: the `user_signup_code` and `user_login_code` email templates and email codes enabled for the
channel's storefront client.

## Passkeys

The login page offers passkeys two ways: "Sign in with a passkey" (`auth.signInWithPasskey()`, any passkey the browser
has for the site) and the email field's autofill (`autocomplete="username webauthn"` and a conditional
`signInWithPasskey({ conditional: true, signal })` started on load and aborted before any other sign-in). A passkey
is two factors, so it never asks for MFA.

`AccountPasskeys` (`src/components/account/account-passkeys.tsx`, on `usePasskeys`) lists, adds, renames and removes
the user's passkeys. Adding needs a sign-in from the last ten minutes; otherwise it offers "Sign in again", which
signs out and comes back to the account page. Errors are named with `passkeyErrorCode`.

Needs in Ominity: passkeys enabled for the storefront client, and every origin the site runs on (`http://localhost:3000`
too) among the channel's domains (Settings → Channels → Domains); otherwise passkeys answer `PASSKEY_NOT_AVAILABLE`.

## Password reset

`AuthForgotPasswordPage` calls `auth.requestPasswordReset({ email, redirectUrl })` with the localized reset page as
`redirectUrl`; the email links there with `?token=&uid=`, and `AuthResetPasswordPage` completes it with
`auth.resetPassword({ token, uid, password })`.

## Social and hosted sign-in

The login view loads the enabled providers on the server (`getSocialProviders` in `src/lib/ominity/auth.ts`, on
`listOminitySocialProviders`, cached for five minutes) and `SocialLoginOptions` links each to
`auth.socialSignInUrl(provider.provider)` (the provider key, `google`). "Prefer Ominity's sign-in page?" links to `auth.hostedSignInUrl(returnTo)`: the
channel's own sign-in page, with OAuth and PKCE. Both come back to `/api/auth/*`, which exchanges the code on the
server, creates the session and redirects to `returnTo` (or the account page), to the MFA page, or to the login page
with `?authError=<code>`, which the page shows. Provider identities must already be linked to an Ominity user;
accounts are never linked by email.

## Account security

`AccountSecurity` (`src/components/account/account-security.tsx`) is built on `useUser` and `useSignIns`:

- profile changes with `profile.update({ firstName, lastName })` (the email is shown, not changed here);
- MFA per method (only the methods the channel offers are listed, each with `enabled`): `enableMfa(method, input)`
  (for `authenticator` with the QR code and `secret`; `sms` takes `{ phone }` in E.164; email and SMS send the first
  code), `confirmMfa(method, code)`, and `disableMfa(method)` after the user confirms;
- new recovery codes with `regenerateRecoveryCodes()`, shown once;
- recent sign-ins from `useSignIns({ pageSize: 10 })`, page by page.

Wrong codes are limited (5 in 15 minutes, 20 a day); the message says how long to wait. These calls are never retried
by the package, so a retry can't count as another wrong code.

The account page also shows `AccountPasskeys` (see [Passkeys](#passkeys)).

## Security boundary

The browser never receives the user's access and refresh tokens or the secret key; the storefront client has no
secret.
`.env.example`'s session secret is a placeholder and must be replaced in production. With the dev tool on, auth
requests are not shown in its request log.

## Removing auth

Pass `auth: false` and `proxy: false` to `createOminityRouteHandlers`, remove the auth and account entries
from `src/locales/routes/*.json` and their views (`_views/auth.tsx`, `_views/account.tsx`, and the entries in `src/app/[[...path]]/_views/index.ts`), and delete
`src/components/auth` and `src/components/account`.
