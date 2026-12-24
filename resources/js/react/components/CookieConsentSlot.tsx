import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { onOutsideChange, sameAnswer, syncConsent } from '../../lib/consent';
import type { CookieConsent } from '../../types';
import { CookieBanner } from './CookieBanner';
import { CookiePreferences } from './CookiePreferences';

const FRAGMENT = '#cookie-settings';

/**
 * The banner and the preferences on every page, from the `cookieConsent` page prop.
 * Covered by the module's E2E tests, not by stories.
 */
export function CookieConsentSlot() {
    const consent = usePage().props.cookieConsent as CookieConsent;
    const { enabled, answered, granted, categories } = consent;
    const optional = categories.filter((category) => !category.required);
    const privacyUrl = route().has('privacy') ? route('privacy') : undefined;
    const [open, setOpen] = useState(false);

    useEffect(() => {
        function followCookie() {
            const current = syncConsent(consent);

            if (!sameAnswer(consent, current)) {
                router.replaceProp('cookieConsent', current);
            }
        }

        followCookie();
        return onOutsideChange(followCookie);
    }, [consent]);

    // Clicks, not `hashchange`: Inertia writes a page's fragment back into the address, and a
    // link to the fragment already there changes nothing.
    useEffect(() => {
        function openFromLink(event: MouseEvent) {
            if ((event.target as Element).closest(`a[href="${FRAGMENT}"]`)) {
                event.preventDefault();
                setOpen(true);
            }
        }

        setOpen(window.location.hash === FRAGMENT);
        document.addEventListener('click', openFromLink);
        return () => document.removeEventListener('click', openFromLink);
    }, []);

    function save(choices: Record<string, boolean>, done?: () => void) {
        router.post(
            route('cookie-consent.store'),
            { version: consent.version, choices },
            {
                // Only the answer comes back, onto the page as it is.
                only: ['cookieConsent'],
                preserveScroll: true,
                preserveUrl: true,
                onSuccess: done,
                // The policy changed meanwhile: the banner asks again.
                onError: done,
            },
        );
    }

    function saveAll(accepted: boolean) {
        save(
            Object.fromEntries(
                optional.map((category) => [category.key, accepted]),
            ),
        );
    }

    return (
        <>
            {enabled && !answered && (
                <CookieBanner
                    position={consent.position}
                    dark={consent.dark}
                    notice={optional.length === 0}
                    privacyUrl={privacyUrl}
                    onAccept={() => saveAll(true)}
                    onReject={() => saveAll(false)}
                    onPreferences={() => setOpen(true)}
                />
            )}
            {optional.length > 0 && (
                <CookiePreferences
                    // A new policy version drops choices not yet saved.
                    key={consent.version}
                    open={open}
                    onOpenChange={setOpen}
                    categories={categories}
                    granted={granted}
                    onSave={(choices) => save(choices, () => setOpen(false))}
                />
            )}
        </>
    );
}
