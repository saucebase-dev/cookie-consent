<?php

namespace Modules\CookieConsent\Providers;

use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Support\Facades\Cookie;
use Inertia\Inertia;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Settings\CookieConsentSettings;
use Saucebase\Core\Providers\ModuleServiceProvider;

class CookieConsentServiceProvider extends ModuleServiceProvider
{
    public function boot(): void
    {
        parent::boot();

        // The browser reads the answer from the cookie, so it can't be encrypted.
        EncryptCookies::except([Consent::COOKIE]);
    }

    protected function shareInertiaData(): void
    {
        // Always: a partial reload has to notice a new policy version too.
        Inertia::share('cookieConsent', Inertia::always(function (): array {
            $consent = app(Consent::class);
            $settings = app(CookieConsentSettings::class);

            // An answer to an old version. A page from the browser's history can still have that
            // version, and would accept it.
            if (request()->hasCookie(Consent::COOKIE) && ! $consent->answered()) {
                Cookie::expire(Consent::COOKIE);
            }

            return [
                'at' => now()->getTimestampMs(),
                'enabled' => $settings->enabled,
                'version' => $settings->version,
                'position' => $settings->position,
                'dark' => $settings->dark,
                'answered' => $consent->answered(),
                'granted' => $consent->granted(),
                'categories' => Consent::categories()
                    ->map(fn (array $category, string $key): array => [
                        'key' => $key,
                        'label' => __($category['label']),
                        'description' => __($category['description']),
                        'required' => $category['required'] ?? false,
                    ])
                    ->values()
                    ->all(),
            ];
        }));
    }
}
