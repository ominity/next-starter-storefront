# Forms

This starter renders Ominity forms with `@ominity/next/forms` through the `form_block` CMS component.

## Where it lives

- Block component: `src/components/cms/form-block.tsx` (server) and `form-block-client.tsx` (the `FormRenderer`)
- The form is embedded in the CMS component (`component.fields.form`)

## Behavior

- Submissions go from the browser straight to the Channel API (`@ominity/api-module-forms`) with the publishable
  key; `FormRenderer` uses the provider's public client when it gets no `client` or `submitUrl`
- File fields are uploaded first (`uploadFormFile`: an upload slot, then a PUT to its URL) and submitted by key
- reCAPTCHA is enabled when it is configured on the form in Ominity; its secret stays in Ominity
- The honeypot field is checked in the browser

## shadcn integration

The block maps shadcn primitives via:

```ts
createShadcnFormComponents({ Input, Textarea, Button })
```

## Requirements

- The Forms module enabled in Ominity
- `OMINITY_PUBLISHABLE_KEY` configured, and the site's domain on the channel
