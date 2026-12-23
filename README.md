# Saucebase Cookie Consent

<div align="center">

[![Tests](https://github.com/saucebase-dev/cookie-consent/actions/workflows/test.yml/badge.svg)](https://github.com/saucebase-dev/cookie-consent/actions/workflows/test.yml)
[![Release](https://img.shields.io/github/v/release/saucebase-dev/cookie-consent)](https://github.com/saucebase-dev/cookie-consent/releases)
[![Saucebase Core](https://img.shields.io/packagist/dependency-v/saucebase/cookie-consent/saucebase%2Fcore?label=Saucebase%20Core&color=FF6B35)](https://github.com/saucebase-dev/core)
[![License](https://img.shields.io/github/license/saucebase-dev/cookie-consent)](LICENSE)

</div>

> [!TIP]
> **Full documentation:** [docs.saucebase.dev/modules/cookie-consent](https://docs.saucebase.dev/modules/cookie-consent/)

Asks visitors before your app uses optional cookies, on Vue or React.

A module for [Saucebase](https://github.com/saucebase-dev/saucebase), the AI-ready Laravel SaaS kit. Modules are Composer packages you add to a Saucebase app; once installed, the code is yours to change.

## Features

- **A banner** with Accept all, Reject all and Preferences, in a corner or a bar along the bottom, until the visitor answers
- **A simple notice** with one Accept button, for an app with only necessary cookies
- **Categories** you set in config: necessary, analytics and marketing to start with
- **An admin page** to turn it on or off, and to choose the categories in use, the banner's position and how long an answer lasts
- **A "Cookie settings" link** in the public footer, so visitors can change their mind
- **One check on the server and in the browser** for any script that needs permission
- **Blocks the scripts you mark** until their category is accepted, such as Google's tag or the Meta Pixel
- **Asks again** when you change your policy or add a category
- **Google Consent Mode**, for Google Analytics, Tag Manager and Ads
- **Vue and React**

The module keeps the visitor's answer and tells your code. It doesn't find trackers by itself: mark each script, or start it from your code, as shown below.

## Install

**New to Saucebase?** Start a new app and pick **cookie-consent** when it asks for modules:

```bash
curl -fsSL https://install.saucebase.dev | bash
```

It installs PHP and Composer if they're missing. With the CLI already installed, run `saucebase new my-app` instead.

**Already have a Saucebase app?** Add it with:

```bash
php artisan saucebase:module-install cookie-consent
npm install && npm run build
```

## Configuration

In the admin panel, under **Settings > Cookie consent**, you choose:

- Which categories visitors are asked about. With none, the banner is a notice with one Accept button.
- Where the banner sits: a corner, or a bar along the bottom.
- Show the cookie banner: off, nobody is asked and only necessary cookies are allowed.
- Always dark: a dark banner on a light page too, so it stands out.
- How many days an answer lasts.
- **Ask everyone again**, for when your cookie policy changes.

The categories themselves, with their text, are in `config/config.php`. The [docs](https://docs.saucebase.dev/modules/cookie-consent/#configuration) cover them and Google Consent Mode.

## Usage

A script tag that must wait for consent, in `resources/views/app.blade.php`:

```html
<script type="text/plain" data-cookie-category="marketing" src="https://example.com/pixel.js"></script>
```

It runs once the visitor accepts its category. If they take it back, the page reloads without it.

On the server:

```php
app(\Modules\CookieConsent\Consent::class)->has('analytics');
```

In a script, now and each time the answer changes:

```ts
import { hasConsent } from '@modules/cookie-consent/resources/js/lib/consent';

export function afterMount() {
    const update = () => (hasConsent('analytics') ? start() : stop());

    window.addEventListener('cookie-consent:change', update);
    update();
}
```

## Testing

```bash
php artisan test modules/cookie-consent/tests
npx playwright test --project="@cookie-consent*"
```

The banner stays until the visitor answers, in your browser tests too. A test that clicks something under it has to answer first.

## License

MIT. See [LICENSE](LICENSE).
