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
- **A "Cookie settings" link** in the public footer, so visitors can change their mind
- **One check on the server and in the browser** for any script that needs permission
- **Asks again** when you change your policy or add a category
- **Google Consent Mode**, for Google Analytics, Tag Manager and Ads
- **Vue and React**

The module keeps the visitor's answer and tells your code. It doesn't find or block trackers by itself: start each one only after its category is accepted, as shown below.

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

The usual changes need only your `.env`:

```env
COOKIE_CONSENT_ANALYTICS=false
COOKIE_CONSENT_MARKETING=false
COOKIE_CONSENT_POSITION=bar
```

With both categories off, the banner is a notice with one Accept button. The position is a corner (`bottom-left` by default) or `bar`. The [docs](https://docs.saucebase.dev/modules/cookie-consent/#configuration) cover the categories, the policy version and Google Consent Mode.

## Usage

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
