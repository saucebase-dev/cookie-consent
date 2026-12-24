import type { CookieCategory } from '../types';

/** The categories the module ships with, for its stories. */
export const categories: CookieCategory[] = [
    {
        key: 'necessary',
        label: 'Necessary',
        description:
            'Keep the site working: signing in, security and your preferences.',
        required: true,
    },
    {
        key: 'analytics',
        label: 'Analytics',
        description:
            'Help us understand how the site is used, so we can improve it.',
        required: false,
    },
    {
        key: 'marketing',
        label: 'Marketing',
        description: 'Measure our campaigns and show you relevant ads.',
        required: false,
    },
];
