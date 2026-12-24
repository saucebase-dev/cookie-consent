---
name: saucebase-cookie-consent-development
description: Work on the Cookie Consent module (modules/cookie-consent) and on anything that needs a visitor's permission - the banner, the settings dialog, consent categories, and starting or stopping analytics and marketing scripts. Use when changing the module, adding a category, or adding a tracker.
---

# Cookie Consent Module

Paths are relative to `modules/cookie-consent/` unless they say otherwise. Commands run from the application root. The README holds the usage and configuration.

## Key files

| File                                              | Role                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/Consent.php`                                 | Reads the visitor's answer from the request's cookie                                                                           |
| `src/Http/Controllers/StoreConsentController.php` | `POST /cookie-consent`: stores the answer, dispatches `ConsentUpdated`                                                         |
| `src/Providers/CookieConsentServiceProvider.php`  | Shares the `cookieConsent` prop                                                                                                |
| `src/Settings/CookieConsentSettings.php`          | On or off, position, categories turned off, days and policy version; `src/Filament/Pages/CookieConsentSettings.php` edits them |
| `resources/js/lib/consent.ts`                     | `hasConsent()` and the `cookie-consent:change` event, for scripts outside components                                           |
| `resources/js/lib/slots.ts`                       | The core slot for each `position`; `app.ts(x)` registers one banner per slot and only the configured one renders               |
| `resources/views/google.blade.php`                | Google Consent Mode, for the app's `<head>`. Needs only the change event's `detail`                                            |
| `CookieConsentSlot`                               | Reads the prop, posts answers, opens the settings, feeds `lib/consent.ts`. Covered by E2E                                      |
| `CookieBanner`, `CookiePreferences`               | Views from props, with stories                                                                                                 |

## Rules

- The answer has one owner, the cookie the server writes. The browser changes it by posting. Safari would delete a cookie that a script wrote after 7 days.
- The cookie is plain text on purpose (`EncryptCookies::except`, not `HttpOnly`): Inertia restores old pages from the history with their old props, so the browser must check the cookie. `syncConsent()` corrects a restored page before anything is announced: the prop with the latest `at` has the settings that count. `Consent` and `lib/consent.ts` read it the same way: change both together.
- The server deletes an answer to an old policy version. Without that, an old page from the history, which carries the old version, would accept it again.
- An answer carries the version the visitor saw, and the server refuses another one. The banner then asks again.
- Other tabs follow a change through `onOutsideChange()`: `cookieStore` where it exists, else when the visitor returns to the tab.
- An answer counts only if it covers every optional category, so a category added or turned on later asks again.
- Read categories through `Consent::categories()`, which leaves out the disabled ones, not from config.
- Turned off (`enabled`), `Consent::categories()` lists only the required ones, so nothing optional is granted, not even an earlier yes. The cookie stays for when it is back on.
- Anything unreadable, missing or of another version counts as no answer: only required categories are granted.
- Reject all looks like Accept all, and optional categories start unchecked. Keep both: consent must be as easy to refuse as to give.
- The settings open on clicks on `a[href="#cookie-settings"]`, not on `hashchange`: Inertia writes a deep link's fragment back into the address, and a second click on it changes nothing.
- A module that must build without this one loads `lib/consent.ts` through `import.meta.glob` (README): a plain import breaks its build.
- The banner sits bottom-left by default. Bottom-right, it covered AI Chat's Send button. On pages with the sidebar it is `fixed` above the user menu: a margin would leave the corner's box over the menu.

- The setting stores the categories turned **off**, so one a developer adds to config is asked about from the start. The admin form shows the ones turned on.
- The bar raises core's bottom corners by its height (`resources/js/lib/corners.ts`), so a bubble there doesn't cover its buttons.
- Marked scripts (`resources/js/lib/scripts.ts`) run after the change event, so Google Consent Mode has the answer before Google's tag starts. Withdrawing one that ran reloads the page: a script can't be unloaded.
- `dark` puts the theme's `dark` class on the banner. The settings dialog keeps the page's colours.
- Category text stays in config: it goes through `__()`, and a text typed in the admin has one language.

## Tests

`tests/Feature/CookieConsentTest.php` covers the answer, versions and validation. `CookieConsentSettingsTest.php` covers the admin page. `resources/js/lib/consent.test.ts` covers the browser helper. `tests/e2e/tests/consent.spec.ts` covers the banner, the settings and withdrawal. The browser tests change settings in the shared database, so they run alone (`playwright.config.ts`) and put them back; run only them with `--no-deps`.
