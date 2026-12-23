<?php

namespace Modules\CookieConsent\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;
use Modules\CookieConsent\Consent;

class StoreConsentRequest extends FormRequest
{
    /** @return array<string, list<string|In>> */
    public function rules(): array
    {
        return collect(Consent::optionalCategories())
            ->mapWithKeys(fn (string $category): array => ["choices.{$category}" => ['required', 'boolean']])
            // The version the visitor saw: a yes to an old policy is no yes to the new one.
            ->put('version', ['required', Rule::in([config('cookie-consent.version')])])
            ->all();
    }

    /** @return array<string, bool> */
    public function choices(): array
    {
        return collect(Consent::optionalCategories())
            ->mapWithKeys(fn (string $category): array => [$category => $this->boolean("choices.{$category}")])
            ->all();
    }
}
