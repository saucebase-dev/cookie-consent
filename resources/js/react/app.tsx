import { usePage } from '@inertiajs/react';
import { registerGlobalComponent } from '@saucebase/react/lib/globalComponents';
import { type BannerPosition, slots } from '../lib/slots';
import { CookieConsentSlot } from './components/CookieConsentSlot';
import { CookieSettingsLink } from './components/CookieSettingsLink';

// One per slot, of which only the configured position renders.
const banners = (Object.keys(slots) as BannerPosition[]).map((position) => ({
    slot: slots[position],
    component: function CookieConsentAtPosition() {
        return usePage().props.cookieConsent?.position === position ? (
            <CookieConsentSlot />
        ) : null;
    },
}));

/** Runs before the first render, on the server too. */
export function setup() {
    banners.forEach(({ slot, component }) =>
        registerGlobalComponent(slot, component),
    );
    registerGlobalComponent('site::footer.links', CookieSettingsLink);
}
