import { beforeEach, expect, it, vi } from 'vitest';
import type { CookieConsent } from '../types';
import { categories } from './categories.fixture';

let consent: typeof import('./consent');
const changed = vi.fn();

/** The page prop as the server renders it for a visitor who hasn't answered. */
const unanswered: CookieConsent = {
    at: 1,
    enabled: true,
    version: 1,
    position: 'bottom-left',
    dark: false,
    answered: false,
    granted: { necessary: true, analytics: false, marketing: false },
    categories,
};

function answer(choices: Record<string, unknown>, version = 1) {
    const value = encodeURIComponent(JSON.stringify({ version, choices }));
    document.cookie = `theme=dark; cookie_consent=${value}; other=1`;
}

beforeEach(async () => {
    vi.resetModules();
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('document', { cookie: '', querySelectorAll: () => [] });
    changed.mockReset();
    window.addEventListener('cookie-consent:change', changed);
    consent = await import('./consent');
});

it('allows nothing before the page has told it the categories', () => {
    answer({ analytics: true, marketing: false });

    expect(consent.hasConsent('analytics')).toBe(false);
});

it('allows only the required categories until there is an answer', () => {
    expect(consent.syncConsent(unanswered)).toEqual(unanswered);

    expect(consent.hasConsent('necessary')).toBe(true);
    expect(consent.hasConsent('analytics')).toBe(false);
    expect(consent.hasConsent('made-up')).toBe(false);
    expect(consent.hasConsent('constructor')).toBe(false);
});

it('announces an answer, with it already in place', () => {
    consent.syncConsent(unanswered);
    changed.mockReset();
    changed.mockImplementation(() =>
        expect(consent.hasConsent('analytics')).toBe(true),
    );

    answer({ analytics: true, marketing: false });
    consent.syncConsent(unanswered);

    expect(changed).toHaveBeenCalledOnce();
    expect(changed.mock.calls[0][0].detail).toEqual({
        necessary: true,
        analytics: true,
        marketing: false,
    });
});

it('trusts the cookie over a page from the history', () => {
    const old = {
        ...unanswered,
        answered: true,
        granted: { necessary: true, analytics: true, marketing: true },
    };
    answer({ analytics: false, marketing: false });
    consent.syncConsent(unanswered);
    changed.mockReset();

    expect(consent.syncConsent(old)).toEqual({ ...unanswered, answered: true });
    expect(changed).not.toHaveBeenCalled();
    expect(consent.hasConsent('analytics')).toBe(false);
});

it('keeps the current policy on a page from before it changed', () => {
    const old = { ...unanswered, answered: true };
    const current = { ...unanswered, at: 2, version: 2, answered: true };
    answer({ analytics: true, marketing: false }, 2);
    consent.syncConsent({ ...unanswered, at: 2, version: 2 });
    changed.mockReset();

    const restored = consent.syncConsent(old);

    expect(restored).toMatchObject({ version: 2, answered: true });
    expect(restored.granted.analytics).toBe(true);
    expect(changed).not.toHaveBeenCalled();
    expect(consent.sameAnswer(old, current)).toBe(false);
});

it('stays off on a page from before it was turned off', () => {
    answer({ analytics: true, marketing: true });
    const off = {
        ...unanswered,
        at: 2,
        enabled: false,
        granted: { necessary: true },
        categories: categories.filter(({ required }) => required),
    };
    consent.syncConsent(off);
    changed.mockReset();

    const restored = consent.syncConsent(unanswered);

    expect(restored.enabled).toBe(false);
    expect(consent.sameAnswer(unanswered, restored)).toBe(false);
    expect(consent.hasConsent('analytics')).toBe(false);
    expect(changed).not.toHaveBeenCalled();
});

it.each([
    ['another version', () => answer({ analytics: true, marketing: false }, 2)],
    ['an answer without a category', () => answer({ analytics: true })],
    ['a value that is not JSON', () => (document.cookie = 'cookie_consent=%')],
    ['no choices', () => (document.cookie = 'cookie_consent={"version":1}')],
])('takes %s as no permission', (_, write) => {
    write();
    consent.syncConsent(unanswered);

    expect(consent.hasConsent('analytics')).toBe(false);
});

it('tells when another tab may have changed the answer, until stopped', () => {
    const cookieStore = new EventTarget();
    Object.assign(window, { cookieStore });
    const callback = vi.fn();
    const stop = consent.onOutsideChange(callback);
    const fire = () => {
        cookieStore.dispatchEvent(new Event('change'));
        window.dispatchEvent(new Event('focus'));
        window.dispatchEvent(new Event('pageshow'));
    };

    fire();
    expect(callback).toHaveBeenCalledTimes(3);

    stop();
    fire();
    expect(callback).toHaveBeenCalledTimes(3);
});

it('works in a browser without cookieStore', () => {
    const callback = vi.fn();
    consent.onOutsideChange(callback);
    window.dispatchEvent(new Event('focus'));

    expect(callback).toHaveBeenCalledOnce();
});
