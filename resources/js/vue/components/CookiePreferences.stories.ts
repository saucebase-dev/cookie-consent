import preview from '@/.storybook/preview';
import { Button } from '@/components/ui/button';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { ref } from 'vue';
import { categories } from '../../lib/categories.fixture';
import CookiePreferences from './CookiePreferences.vue';

/**
 * The visitor's choice, category by category. Required categories stay on.
 *
 * `CookieConsentSlot` opens it from the banner and from any link to `#cookie-settings`,
 * and closes it once the answer is saved.
 */
const meta = preview.meta({
    title: 'CookieConsent/CookiePreferences',
    component: CookiePreferences,
    args: {
        categories,
        granted: { necessary: true, analytics: false, marketing: false },
    },
    // A button opens it, as the banner and the footer's link do.
    render: (args) => ({
        components: { Button, CookiePreferences },
        setup: () => ({ args, open: ref(false) }),
        template: `
            <Button variant="outline" @click="open = true">Cookie settings</Button>
            <CookiePreferences v-bind="args" v-model:open="open" />`,
    }),
});
export default meta;

/** The visitor turns one category on; saving sends every category. */
export const Default = meta.story({
    args: { onSave: fn() },
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', { name: 'Cookie settings' }),
        );
        await expect(
            await screen.findByRole('checkbox', { name: 'Necessary' }),
        ).toBeDisabled();

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'Analytics' }),
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Save choices' }),
        );

        await expect(args.onSave).toHaveBeenCalledWith({
            necessary: true,
            analytics: true,
            marketing: false,
        });
    },
});

/** Closed without saving: the next opening shows the saved answer again. */
export const Unsaved = meta.story({
    args: { granted: { necessary: true, analytics: true, marketing: false } },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Cookie settings' });

        await userEvent.click(trigger);
        await userEvent.click(
            await screen.findByRole('checkbox', { name: 'Analytics' }),
        );
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        // The page takes clicks again just after the dialog has gone.
        await waitFor(() =>
            expect(document.body).not.toHaveStyle({ pointerEvents: 'none' }),
        );

        await userEvent.click(trigger);
        await expect(
            await screen.findByRole('checkbox', { name: 'Analytics' }),
        ).toBeChecked();
    },
});
