<?php

namespace Modules\CookieConsent\Settings;

use Modules\CookieConsent\Enums\BannerPosition;
use Spatie\LaravelSettings\Settings;

class CookieConsentSettings extends Settings
{
    /** Off, nobody is asked, and only the required categories are allowed. */
    public bool $enabled;

    public BannerPosition $position;

    /** The banner is dark on a light page too, to stand out. On a dark page it already is. */
    public bool $dark;

    /**
     * Keys from the `categories` config. The ones turned off, so a category a developer adds
     * is asked about from the start.
     *
     * @var list<string>
     */
    public array $disabled_categories;

    /** How long an answer lasts before the banner asks again. */
    public int $days;

    /** The policy version. A new one asks every visitor again. */
    public int $version;

    public static function group(): string
    {
        return 'cookie-consent';
    }
}
