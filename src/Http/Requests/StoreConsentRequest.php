<?php

namespace Modules\CookieConsent\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Settings\CookieConsentSettings;

class StoreConsentRequest extends FormRequest
{
    /** @return array<string, list<string|In>> */
    public function rules(): array
    {
        return collect(Consent::optionalCategories())
            ->mapWithKeys(fn (string $category): array => ['choices.'.str_replace('.', '\\.', $category) => ['required', 'boolean']])
            // The version the visitor saw: a yes to an old policy is no yes to the new one.
            ->put('version', ['required', Rule::in([app(CookieConsentSettings::class)->version])])
            ->all();
    }

    /** @return array<string, bool> */
    public function choices(): array
    {
        return collect(Consent::optionalCategories())
            ->mapWithKeys(fn (string $category): array => [$category => (bool) $this->input('choices')[$category]])
            ->all();
    }
}
