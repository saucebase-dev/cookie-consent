<?php

return [
    /*
     * How many days an answer lasts before the banner asks again.
     */
    'days' => 180,

    /*
     * Raise this when your cookie policy changes: every visitor is asked again, and nothing
     * optional is allowed until they answer. A category you add asks again by itself.
     */
    'version' => 1,

    /*
     * Where the banner sits: `top-left`, `top-right`, `bottom-left`, `bottom-right`, or
     * `bar` for a bar along the bottom.
     */
    'position' => env('COOKIE_CONSENT_POSITION', 'bottom-left'),

    /*
     * What a visitor can agree to. A `required` category is always on; the others stay off
     * until accepted. Disable the ones your app doesn't use. With none left to ask about, the
     * banner becomes a notice with one Accept button.
     *
     * Labels and descriptions go through `__()`: translate them in `lang/<locale>.json`.
     */
    'categories' => [
        'necessary' => [
            'label' => 'Necessary',
            'description' => 'Keep the site working: signing in, security and your preferences.',
            'required' => true,
        ],
        'analytics' => [
            'enabled' => env('COOKIE_CONSENT_ANALYTICS', true),
            'label' => 'Analytics',
            'description' => 'Help us understand how the site is used, so we can improve it.',
        ],
        'marketing' => [
            'enabled' => env('COOKIE_CONSENT_MARKETING', true),
            'label' => 'Marketing',
            'description' => 'Measure our campaigns and show you relevant ads.',
        ],
    ],

    /*
     * Google Consent Mode: which category allows each Google signal. Used only where your
     * app includes the `cookie-consent::google` view.
     */
    'google' => [
        'analytics_storage' => 'analytics',
        'ad_storage' => 'marketing',
        'ad_user_data' => 'marketing',
        'ad_personalization' => 'marketing',
    ],
];
