import { usePage } from '@inertiajs/vue3';
import { registerGlobalComponent } from '@saucebase/vue/lib/globalComponents';
import { h } from 'vue';
import { type BannerPosition, slots } from '../lib/slots';
import CookieConsentSlot from './components/CookieConsentSlot.vue';
import CookieSettingsLink from './components/CookieSettingsLink.vue';

// One per slot, of which only the configured position renders.
const banners = (Object.keys(slots) as BannerPosition[]).map((position) => ({
    slot: slots[position],
    component: () =>
        usePage().props.cookieConsent?.position === position
            ? h(CookieConsentSlot)
            : null,
}));

/** Runs before the first render, on the server too. */
export function setup() {
    banners.forEach(({ slot, component }) =>
        registerGlobalComponent(slot, component),
    );
    registerGlobalComponent('site::footer.links', CookieSettingsLink);
}
