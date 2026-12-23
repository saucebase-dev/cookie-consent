import preview from '@/.storybook/preview';
import { expect, fn } from 'storybook/test';
import { CookieBanner } from './CookieBanner';

/**
 * Asks for consent to the optional cookies. It sits in a corner, or in a bar along
 * the bottom, and never blocks the page. Reject and Accept look the same, so neither answer is pushed.
 *
 * `CookieConsentSlot` puts it on every page until the visitor answers, and saves the answer.
 */
const meta = preview.meta({
    title: 'CookieConsent/CookieBanner',
    component: CookieBanner,
    args: { privacyUrl: '#' },
});
export default meta;

/** Accept, Reject and Preferences, each reported to whoever shows the banner. */
export const Default = meta.story({
    args: { onAccept: fn(), onReject: fn(), onPreferences: fn() },
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Reject all' }),
        );
        await expect(args.onReject).toHaveBeenCalledOnce();
        await expect(args.onAccept).not.toHaveBeenCalled();

        await userEvent.click(
            canvas.getByRole('button', { name: 'Accept all' }),
        );
        await expect(args.onAccept).toHaveBeenCalledOnce();

        await userEvent.click(
            canvas.getByRole('button', { name: 'Preferences' }),
        );
        await expect(args.onPreferences).toHaveBeenCalledOnce();
    },
});

/** An app with no privacy page: no link. */
export const WithoutPrivacyPolicy = meta.story({
    args: { privacyUrl: undefined },
    play: async ({ canvas }) => {
        await expect(canvas.queryByRole('link')).toBeNull();
    },
});

/** An app with only the required cookies: nothing to choose, one button. */
export const Notice = meta.story({
    args: { notice: true, onAccept: fn() },
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getAllByRole('button')).toHaveLength(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
        await expect(args.onAccept).toHaveBeenCalledOnce();
    },
});

/** The `position` setting on `bar`. */
export const Bar = meta.story({ args: { position: 'bar' } });

/** The `dark` setting: dark on a light page too, with the theme's own dark colours. */
export const Dark = meta.story({
    args: { dark: true },
    globals: { theme: 'light' },
    play: async ({ canvas }) => {
        const banner = getComputedStyle(canvas.getByRole('region'));
        const page = getComputedStyle(document.documentElement);

        await expect(banner.getPropertyValue('--popover')).not.toBe(
            page.getPropertyValue('--popover'),
        );
    },
});
