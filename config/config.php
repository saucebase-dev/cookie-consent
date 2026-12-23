<?php

/*
 * What a developer sets. The banner's position, which categories are in use, how long an
 * answer lasts and asking everyone again are in the admin panel, under Settings.
 */
return [
    /*
     * What a visitor can agree to. A `required` category is always on; the others stay off
     * until accepted. A category you add asks every visitor again by itself.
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
            'label' => 'Analytics',
            'description' => 'Help us understand how the site is used, so we can improve it.',
        ],
        'marketing' => [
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
