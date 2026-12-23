<?php

namespace Modules\CookieConsent;

use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Modules\CookieConsent\Settings\CookieConsentSettings;

/**
 * What the current visitor agreed to, read from their cookie. Nothing optional is allowed
 * until they answer. A queued job has no visitor, so check before dispatching one.
 */
class Consent
{
    /** Unencrypted, so the browser reads the same answer. `resources/js/lib/consent.ts` names it too. */
    public const string COOKIE = 'cookie_consent';

    public function __construct(private Request $request) {}

    public function has(string $category): bool
    {
        return $this->granted()[$category] ?? false;
    }

    /** Whether the visitor answered the current policy version, whatever the answer. */
    public function answered(): bool
    {
        return $this->choices() !== null;
    }

    /** @return array<string, bool> every category, the required ones included */
    public function granted(): array
    {
        $choices = $this->choices() ?? [];

        return self::categories()
            ->map(fn (array $category, string $key): bool => ($category['required'] ?? false) || ($choices[$key] ?? null) === true)
            ->all();
    }

    /** @return Collection<string, array<string, mixed>> the categories this app uses, only the required ones while the banner is off */
    public static function categories(): Collection
    {
        $settings = app(CookieConsentSettings::class);

        return self::configured()
            ->reject(fn (array $category, string $key): bool => ! ($category['required'] ?? false)
                // Without the banner nobody can take a yes back, so an earlier one doesn't count either.
                && (! $settings->enabled || in_array($key, $settings->disabled_categories, true)));
    }

    /** @return Collection<string, array<string, mixed>> the categories from config, also the ones turned off */
    public static function configured(): Collection
    {
        return collect(config('cookie-consent.categories'));
    }

    /** @return list<string> the categories a visitor is asked about */
    public static function optionalCategories(): array
    {
        return self::categories()
            ->reject(fn (array $category): bool => $category['required'] ?? false)
            ->keys()
            ->all();
    }

    /** @return array<string, mixed>|null null until the visitor answers the current version, for every category */
    private function choices(): ?array
    {
        $answer = json_decode($this->request->cookies->getString(self::COOKIE), true);

        if (! is_array($answer) || ($answer['version'] ?? null) !== app(CookieConsentSettings::class)->version) {
            return null;
        }

        $choices = $answer['choices'] ?? null;

        return is_array($choices) && ! array_diff(self::optionalCategories(), array_keys($choices)) ? $choices : null;
    }
}
