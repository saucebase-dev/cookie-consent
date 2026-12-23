import preview from '@/.storybook/preview';
import { Button } from '@/components/ui/button';
import { type ComponentProps, useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { categories } from '../../lib/categories.fixture';
import { CookiePreferences } from './CookiePreferences';

/**
 * The visitor's choice, category by category. Required categories stay on.
 *
 * `CookieConsentSlot` opens it from the banner and from any link to `#cookie-settings`,
 * and closes it once the answer is saved.
 */
const meta = preview.meta({
    title: 'CookieConsent/CookiePreferences',
    component: CookiePreferences,
    // The render passes the handler: the cast says the args needn't.
    args: {
        open: false,
        categories,
        granted: {
            necessary: true,
            analytics: false,
            marketing: false,
        } as Record<string, boolean>,
    } as ComponentProps<typeof CookiePreferences>,
    // A button opens it, as the banner and the footer's link do.
    render: function Render(args) {
        const [open, setOpen] = useState(args.open);

        return (
            <>
                <Button variant="outline" onClick={() => setOpen(true)}>
                    Cookie settings
                </Button>
                <CookiePreferences
                    {...args}
                    open={open}
                    onOpenChange={setOpen}
                />
            </>
        );
    },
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
