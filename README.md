# Saucebase Cookie Consent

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

```bash
php artisan saucebase:module-install cookie-consent
npm install && npm run build
```

The footer link needs a footer that renders the `site::footer.links` slot, as new apps have. In an older app, or anywhere else, add the link yourself:

```html
<a href="#cookie-settings">Cookie settings</a>
```

A plain anchor with exactly that address opens the settings on any page of the app, signed in or not. Don't use Inertia's `Link` for it.

## Configuration

`modules/cookie-consent/config/config.php`:

| Key | Default | Description |
| --- | --- | --- |
| `days` | `180` | How long the answer lasts before the banner asks again |
| `version` | `1` | Raise it to ask every visitor again |
| `position` | `bottom-left` | `top-left`, `top-right`, `bottom-left`, `bottom-right`, or `bar` for a bar along the bottom |
| `categories` | necessary, analytics, marketing | What visitors can agree to |
| `google` | the four ad and analytics signals | Which category allows each Google signal |

The usual changes need only your `.env`:

```env
COOKIE_CONSENT_ANALYTICS=false
COOKIE_CONSENT_MARKETING=false
COOKIE_CONSENT_POSITION=bar
```

Turn off the categories your app doesn't use. With both off, the banner becomes a notice with one Accept button, and the footer link goes away because there is nothing to choose.

Try the position on your signed-in pages too. Bottom-right covers AI Chat's Send button until the visitor answers, and the bar covers the user menu.

Each category has a `label`, a `description` and, when visitors can't turn it off, `'required' => true`. Raise `version` when your policy changes. A category you add or turn on asks every visitor again by itself. Until they answer, nothing optional is allowed.

To translate a category, add its label and description to `lang/<locale>.json`. `translatable:export` doesn't find them, because they live in config.

## Usage

### On the server

```php
use Modules\CookieConsent\Consent;

if (app(Consent::class)->has('analytics')) {
    // ...
}
```

It reads the current request's cookie, so check before you dispatch a job: a queue worker has no visitor.

### In a component

Every Inertia page carries the `cookieConsent` prop, and it updates when the visitor changes their answer. Use it for what a page shows:

```ts
page.props.cookieConsent?.granted.analytics; // true or false
```

| Field | Description |
| --- | --- |
| `answered` | Whether the visitor answered the current version, even with "Reject all" |
| `granted` | Every category and whether it is allowed |
| `categories` | The categories as the settings show them |

### In a tracker or any other script

`hasConsent()` reads the answer from the visitor's cookie, and the `cookie-consent:change` event on `window` says when to look again. Start in `afterMount()`, which runs only in the browser:

```ts
import { hasConsent } from '@modules/cookie-consent/resources/js/lib/consent';

export function afterMount() {
    const update = () => (hasConsent('analytics') ? start() : stop());

    window.addEventListener('cookie-consent:change', update);
    update();
}
```

`stop()` must also remove the cookies the tracker set: the module doesn't know their names.

Use this, not the prop, to start and stop a tracker. After the Back button, a page can carry an old answer for a moment before the module corrects it.

In a module that should also build without this one, load the file with a glob, which is empty when the module isn't installed:

```ts
const [consent] = Object.values(
    import.meta.glob<typeof import('@modules/cookie-consent/resources/js/lib/consent')>(
        '/modules/cookie-consent/resources/js/lib/consent.ts',
        { eager: true },
    ),
);
```

The event's `detail` holds the granted categories, for a script that can't import `hasConsent()`.

### Google Consent Mode

If you use a Google tag, include this view in the `<head>` of `resources/views/app.blade.php`, above the tag:

```blade
@include('cookie-consent::google')
{{-- your Google tag here --}}
```

Every signal starts denied, and Google hears the visitor's answer on each page and each time it changes. The `google` config key maps the signals: analytics allows `analytics_storage`; marketing allows `ad_storage`, `ad_user_data` and `ad_personalization`.

Google's tag still loads before the visitor answers, and sends it measurements without cookies. To send nothing before consent, load the tag yourself once its category is accepted, as in the section above.

### Keeping a record

The answer lives only in the visitor's browser, in the `cookie_consent` cookie. To keep proof of consent, listen to `Modules\CookieConsent\Events\ConsentUpdated`. Its `choices` hold the optional categories, accepted or not.

## Testing

```bash
php artisan test modules/cookie-consent/tests
npx playwright test --project="@cookie-consent*"
```

The banner stays until the visitor answers, in your browser tests too. A test that clicks something under it has to answer first.

## License

MIT. See [LICENSE](LICENSE).
