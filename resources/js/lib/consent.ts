import type { CookieConsent } from '../types';
import { runScripts } from './scripts';

/** Written by the server (`Consent::COOKIE`), in plain text so this can read it. */
const COOKIE = 'cookie_consent';

/** Fired on `window` when the visitor's answer arrives or changes, withdrawals included. `detail` holds the granted categories. */
const CHANGE = 'cookie-consent:change';

let latest: CookieConsent | null = null;

function storedAnswer(): Partial<{
    version: unknown;
    choices: unknown;
}> | null {
    const prefix = `${COOKIE}=`;
    const value = document.cookie
        .split('; ')
        .find((cookie) => cookie.startsWith(prefix))
        ?.slice(prefix.length);

    try {
        return JSON.parse(decodeURIComponent(value ?? 'null'));
    } catch {
        return null;
    }
}

/** The prop with the answer the cookie holds now, as `Consent` reads it on the server. */
function fromCookie(page: CookieConsent): CookieConsent {
    const answer = storedAnswer();
    // A page from before the policy changed: the visitor already answered the new one.
    const consent =
        latest &&
        answer?.version === latest.version &&
        answer.version !== page.version
            ? latest
            : page;
    const given =
        answer?.version === consent.version &&
        typeof answer.choices === 'object'
            ? (answer.choices as Record<string, unknown> | null)
            : null;
    // A category added since: ask again.
    const choices =
        given &&
        consent.categories.every(
            ({ key, required }) => required || key in given,
        )
            ? given
            : null;

    return {
        ...consent,
        answered: choices !== null,
        granted: Object.fromEntries(
            consent.categories.map(({ key, required }) => [
                key,
                required || choices?.[key] === true,
            ]),
        ),
    };
}

/**
 * Whether the visitor allows a category right now. For scripts outside components, together
 * with the `cookie-consent:change` event.
 */
export function hasConsent(category: string): boolean {
    return latest !== null && fromCookie(latest).granted[category] === true;
}

/**
 * Takes each page's prop, announces a changed answer, and returns the prop with the answer
 * that counts: Inertia restores old pages from the history, with the answer of back then.
 */
export function syncConsent(consent: CookieConsent): CookieConsent {
    const before = JSON.stringify(latest?.granted);

    latest = fromCookie(consent);

    if (JSON.stringify(latest.granted) !== before) {
        window.dispatchEvent(
            new CustomEvent(CHANGE, { detail: latest.granted }),
        );
        // After the event: Google has to hear the answer before its tag starts.
        runScripts(latest.granted);
    }

    return latest;
}

/**
 * Calls back when the answer may have changed outside this page: in another tab, or while the
 * browser kept this page for the Back button. Returns a function that stops it.
 */
export function onOutsideChange(callback: () => void): () => void {
    const stop = new AbortController();
    const options = { signal: stop.signal };

    // Missing in older browsers and on plain HTTP, where `focus` catches up.
    window.cookieStore?.addEventListener('change', callback, options);
    window.addEventListener('focus', callback, options);
    window.addEventListener('pageshow', callback, options);

    return () => stop.abort();
}

/** Whether two props hold the same answer to the same policy. */
export function sameAnswer(a: CookieConsent, b: CookieConsent): boolean {
    return (
        a.version === b.version &&
        a.answered === b.answered &&
        JSON.stringify(a.granted) === JSON.stringify(b.granted)
    );
}
