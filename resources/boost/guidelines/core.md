## Cookie Consent module

`modules/cookie-consent` (namespace `Modules\CookieConsent`) asks visitors for consent to optional cookies and tells the app their answer. No pages or tables: the banner mounts in core's `app::corner.*` slots or as a bar (`cookie-consent.position`), the footer link in `site::footer.links`.

- Anything that tracks runs only while its category is granted, and stops when it is withdrawn: `app(Consent::class)->has('analytics')` on the server, `hasConsent()` with the `cookie-consent:change` event in the browser.
- The server writes the cookie; the browser only reads it. Never set it from JavaScript.
- Raise `cookie-consent.version` when the policy changes. A new category asks again by itself.
- Turn off categories the app doesn't use (`COOKIE_CONSENT_ANALYTICS`, `COOKIE_CONSENT_MARKETING`). With none left the banner is a plain notice.
- With a Google tag, `@include('cookie-consent::google')` goes above it in the `<head>`.

Activate the `saucebase-cookie-consent-development` skill before changing this module.
