<?php

namespace Modules\CookieConsent\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Events\ConsentUpdated;
use Modules\CookieConsent\Http\Requests\StoreConsentRequest;
use Modules\CookieConsent\Settings\CookieConsentSettings;

class StoreConsentController
{
    public function __invoke(StoreConsentRequest $request, CookieConsentSettings $settings): RedirectResponse
    {
        $choices = $request->choices();

        event(new ConsentUpdated($choices));

        // Set by the server, not in the browser: Safari drops a script's cookies after 7 days.
        return back()->withCookie(cookie(
            Consent::COOKIE,
            json_encode(['version' => $settings->version, 'choices' => $choices]),
            60 * 24 * $settings->days,
            httpOnly: false,
        ));
    }
}
