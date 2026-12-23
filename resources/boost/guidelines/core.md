## Cookie Consent module

`modules/cookie-consent` (namespace `Modules\CookieConsent`) asks visitors for consent to optional cookies and tells the app their answer. No pages or tables: the banner mounts in core's `app::corner.*` slots or as a bar (the `position` setting), the footer link in `site::footer.links`.

- Anything that tracks runs only while its category is granted, and stops when it is withdrawn: `app(Consent::class)->has('analytics')` on the server, `hasConsent()` with the `cookie-consent:change` event in the browser.
- The server writes the cookie; the browser only reads it. Never set it from JavaScript.
- On or off, position, categories in use, days and the policy version are `CookieConsentSettings`, edited in the admin panel. The categories' text and the Google signals are config.
- When the policy changes, an admin clicks "Ask everyone again", which raises `version`. A new category asks again by itself.
- Turn off categories the app doesn't use in the admin panel. With none left the banner is a plain notice.
- A pasted third-party script waits for consent with `type="text/plain" data-cookie-category="marketing"` in the Blade layout.
- With a Google tag, `@include('cookie-consent::google')` goes above it in the `<head>`.

Activate the `saucebase-cookie-consent-development` skill before changing this module.
