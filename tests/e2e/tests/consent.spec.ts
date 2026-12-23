import { expect, test } from '@e2e/fixtures';
import type { Page } from '@playwright/test';

type Counted = Window & { consentChanges: number };

/** In the browser: counts the event that scripts listen to. */
function startCounting() {
    const counted = window as unknown as Counted;
    counted.consentChanges = 0;
    window.addEventListener(
        'cookie-consent:change',
        () => counted.consentChanges++,
    );
}

const readCount = (page: Page) => () =>
    page.evaluate(() => (window as unknown as Counted).consentChanges);

async function countChanges(page: Page) {
    await page.addInitScript(startCounting);

    return readCount(page);
}

async function countChangesFromNow(page: Page) {
    await page.evaluate(startCounting);

    return readCount(page);
}

test.describe('Cookie consent', () => {
    for (const [answer, checked] of [
        ['accept', 'checked'],
        ['reject', 'unchecked'],
    ]) {
        test(`${answer} is remembered, and shown in the settings`, async ({
            page,
        }) => {
            await page.goto('/');
            await page.getByTestId(`cookie-${answer}`).click();
            await expect(page.getByTestId('cookie-banner')).toBeHidden();

            await page.reload();
            await expect(
                page.getByTestId('cookie-settings-link'),
            ).toBeVisible();
            await expect(page.getByTestId('cookie-banner')).toBeHidden();

            await page.getByTestId('cookie-settings-link').click();
            await expect(
                page.getByTestId('cookie-category-analytics'),
            ).toHaveAttribute('data-state', checked);
        });
    }

    test('one category can be allowed, then withdrawn', async ({ page }) => {
        const changes = await countChanges(page);
        await page.goto('/');
        await expect.poll(changes).toBe(1);

        await page.getByTestId('cookie-preferences').click();
        await page.getByTestId('cookie-category-analytics').click();
        await page.getByTestId('cookie-save').click();
        await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();
        await expect.poll(changes).toBe(2);

        await page.getByTestId('cookie-settings-link').click();
        await expect(
            page.getByTestId('cookie-category-analytics'),
        ).toHaveAttribute('data-state', 'checked');
        await expect(
            page.getByTestId('cookie-category-marketing'),
        ).toHaveAttribute('data-state', 'unchecked');
        await page.getByTestId('cookie-category-analytics').click();
        await page.getByTestId('cookie-save').click();
        await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        await expect.poll(changes).toBe(3);
    });

    test('a link to #cookie-settings opens the settings, again and again', async ({
        page,
    }) => {
        await page.goto('/#cookie-settings');
        await expect(page.getByTestId('cookie-dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('cookie-dialog')).toBeHidden();

        // Closing without saving is no answer.
        await expect(page.getByTestId('cookie-banner')).toBeVisible();

        await page.getByTestId('cookie-settings-link').click();
        await expect(page.getByTestId('cookie-dialog')).toBeVisible();
    });

    test('going back to an older page keeps the latest answer', async ({
        page,
    }) => {
        await page.goto('/');
        await page.getByTestId('cookie-accept').click();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();

        // Inertia keeps the first page, with everything allowed, in the history.
        await page.locator('footer a[href$="/privacy"]').click();
        await page.waitForURL('**/privacy');
        await page.getByTestId('cookie-settings-link').click();
        await page.getByTestId('cookie-category-analytics').click();
        await page.getByTestId('cookie-save').click();
        await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        const changes = await countChangesFromNow(page);

        await page.goBack();
        await expect(page).not.toHaveURL(/privacy/);
        await page.getByTestId('cookie-settings-link').click();
        await expect(
            page.getByTestId('cookie-category-analytics'),
        ).toHaveAttribute('data-state', 'unchecked');
        // Never announced, so no script started again in between.
        expect(await changes()).toBe(0);
    });

    test('settings opened while the answer is on its way stay open', async ({
        page,
    }) => {
        await page.goto('/');
        await page.route('**/cookie-consent', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            await route.continue();
        });
        const saved = page.waitForResponse(
            (response) =>
                response.request().redirectedFrom() !== null && response.ok(),
        );
        await page.getByTestId('cookie-accept').click();
        await page.getByTestId('cookie-settings-link').click();
        await saved;
        await expect(page.getByTestId('cookie-banner')).toBeHidden();
        // Closing would take an animation: give it the time.
        await page.waitForTimeout(300);

        await expect(page.getByTestId('cookie-dialog')).toBeVisible();
    });

    test('an answer to a policy that changed meanwhile asks again', async ({
        page,
        laravel,
    }) => {
        await page.goto('/');
        await laravel.config('cookie-consent.version', 2);
        await page.getByTestId('cookie-preferences').click();
        await page.getByTestId('cookie-save').click();

        await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        await expect(page.getByTestId('cookie-banner')).toBeVisible();
    });

    test('an answer in one tab reaches the other', async ({
        page,
        context,
    }) => {
        await page.goto('/');
        const other = await context.newPage();
        await other.goto('/');
        await expect(other.getByTestId('cookie-banner')).toBeVisible();
        const changes = await countChangesFromNow(other);

        await page.getByTestId('cookie-accept').click();
        await expect(other.getByTestId('cookie-banner')).toBeHidden();
        await expect.poll(changes).toBe(1);

        await page.getByTestId('cookie-settings-link').click();
        await page.getByTestId('cookie-category-analytics').click();
        await page.getByTestId('cookie-save').click();
        await expect.poll(changes).toBe(2);

        await other.getByTestId('cookie-settings-link').click();
        await expect(
            other.getByTestId('cookie-category-analytics'),
        ).toHaveAttribute('data-state', 'unchecked');
    });

    test('the unanswered banner leaves the user menu free', async ({
        page,
        credentials,
        loginAs,
    }) => {
        await loginAs(credentials.user);
        await page.goto('/dashboard');
        await expect(page.getByTestId('cookie-banner')).toBeVisible();

        await page.getByTestId('user-menu-trigger').click();
        await expect(page.getByTestId('user-menu-trigger')).toHaveAttribute(
            'data-state',
            'open',
        );
    });

    test('with nothing optional, a notice asks for one click', async ({
        page,
        laravel,
    }) => {
        await laravel.config(
            'cookie-consent.categories.analytics.enabled',
            false,
        );
        await laravel.config(
            'cookie-consent.categories.marketing.enabled',
            false,
        );
        await page.goto('/');

        await expect(page.getByTestId('cookie-reject')).toHaveCount(0);
        await expect(page.getByTestId('cookie-preferences')).toHaveCount(0);
        await expect(page.getByTestId('cookie-settings-link')).toHaveCount(0);
        await page.getByTestId('cookie-accept').click();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();

        await page.reload();
        await expect(page.locator('footer')).toBeVisible();
        await expect(page.getByTestId('cookie-banner')).toHaveCount(0);
    });

    for (const [position, expected] of Object.entries({
        'top-left': { x: 24, y: 24 },
        'top-right': { right: 24, y: 24 },
        'bottom-right': { right: 24, bottom: 24 },
        bar: { x: 0, right: 0, bottom: 0 },
    })) {
        test(`the banner can sit at ${position}`, async ({ page, laravel }) => {
            await laravel.config('cookie-consent.position', position);
            await page.goto('/');
            await expect(page.getByTestId('cookie-banner')).toHaveCount(1);

            await expect
                .poll(() =>
                    page.getByTestId('cookie-banner').evaluate((banner) => {
                        const box = banner.getBoundingClientRect();
                        const { clientWidth, clientHeight } =
                            document.documentElement;

                        return {
                            x: Math.round(box.x),
                            y: Math.round(box.y),
                            right: Math.round(clientWidth - box.right),
                            bottom: Math.round(clientHeight - box.bottom),
                        };
                    }),
                )
                .toMatchObject(expected);
        });
    }

    test('Google is told no first, then the answer, also after a reload', async ({
        page,
        laravel,
    }) => {
        // As an app has it in its <head>, above the Google tag.
        const view = await laravel.callFunction<string>(
            String.raw`Illuminate\Support\Facades\Blade::render`,
            ["@include('cookie-consent::google')"],
        );
        await page.addInitScript(view.replace(/<\/?script>/g, ''));
        const commands = () =>
            page.evaluate(() =>
                (
                    window as unknown as { dataLayer: ArrayLike<unknown>[] }
                ).dataLayer.map((command) => Array.from(command)),
            );
        const state = (analytics: string, ads: string) => ({
            analytics_storage: analytics,
            ad_storage: ads,
            ad_user_data: ads,
            ad_personalization: ads,
        });

        await page.goto('/');
        await expect.poll(commands).toEqual([
            [
                'consent',
                'default',
                { ...state('denied', 'denied'), wait_for_update: 500 },
            ],
            ['consent', 'update', state('denied', 'denied')],
        ]);

        await page.getByTestId('cookie-preferences').click();
        await page.getByTestId('cookie-category-analytics').click();
        await page.getByTestId('cookie-save').click();
        await expect
            .poll(async () => (await commands()).at(-1))
            .toEqual(['consent', 'update', state('granted', 'denied')]);

        await page.reload();
        await expect
            .poll(async () => (await commands()).slice(1))
            .toEqual([['consent', 'update', state('granted', 'denied')]]);
    });
});
