import { usePage } from '@inertiajs/react';
import { useT } from '@saucebase/react/i18n';

/** A plain anchor: `CookieConsentSlot` opens the preferences on this fragment. */
export function CookieSettingsLink() {
    const t = useT();
    const { cookieConsent } = usePage().props;

    if (!cookieConsent?.categories.some(({ required }) => !required)) {
        return null;
    }

    return (
        <a
            href="#cookie-settings"
            className="hover:text-foreground"
            data-testid="cookie-settings-link"
        >
            {t('Cookie settings')}
        </a>
    );
}
