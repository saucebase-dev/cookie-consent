import type { CookieConsent } from '.';

declare module '@inertiajs/core' {
    interface PageProps {
        cookieConsent?: CookieConsent;
    }
}

export {};
