import { expect, test } from '@e2e/fixtures';
import type { Page } from '@playwright/test';
import type { Laravel } from '@saucebase/laravel-playwright';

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

const DEFAULTS = {
    enabled: true,
    position: 'bottom-left',
    dark: false,
    disabled_categories: [],
    days: 180,
    version: 1,
};

/** The settings are in the database, so every test shares them: `afterEach` puts them back. */
async function set(
    laravel: Laravel,
    settings: Partial<Record<keyof typeof DEFAULTS, unknown>>,
) {
    for (const [name, value] of Object.entries(settings)) {
        await laravel.query(
            'UPDATE settings SET payload = ? WHERE name = ? AND `group` = ?',
            [JSON.stringify(value), name, 'cookie-consent'],
        );
    }
}

async function stored(laravel: Laravel, name: keyof typeof DEFAULTS) {
    const [row] = await laravel.select(
        'SELECT payload FROM settings WHERE name = :name AND `group` = :group',
        { name, group: 'cookie-consent' },
    );

    return JSON.parse(row.payload as string);
}

test.describe('Cookie consent', () => {
    // One at a time: see `set()`.
    test.describe.configure({ mode: 'default' });
    test.afterEach(({ laravel }) => set(laravel, DEFAULTS));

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
        await set(laravel, { version: 2 });
        await page.getByTestId('cookie-preferences').click();
        await page.getByTestId('cookie-save').click();

        await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        await expect(page.getByTestId('cookie-banner')).toBeVisible();
    });

    test('choices not yet saved are dropped when the policy changes', async ({
        page,
        laravel,
    }) => {
        await page.goto('/');
        await page.getByTestId('cookie-preferences').click();
        const analytics = page.getByTestId('cookie-category-analytics');
        await analytics.click();
        await expect(analytics).toHaveAttribute('data-state', 'checked');

        await set(laravel, { version: 2 });
        // Any visit brings the new policy; the open dialog covers the links, so not a real click.
        await page
            .locator('footer a[href$="/privacy"]')
            .evaluate((link: HTMLAnchorElement) => link.click());
        await page.waitForURL('**/privacy');

        await expect(analytics).toHaveAttribute('data-state', 'unchecked');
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
        await set(laravel, {
            disabled_categories: ['analytics', 'marketing'],
        });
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

    for (const position of ['top-left', 'top-right', 'bottom-right']) {
        test(`the banner can sit at ${position}`, async ({ page, laravel }) => {
            await set(laravel, { position });
            await page.goto('/');

            await expect(
                page
                    .locator(`[data-corner=${position}]`)
                    .getByTestId('cookie-banner'),
            ).toBeVisible();
            await expect(page.getByTestId('cookie-banner')).toHaveCount(1);
        });
    }

    test('the banner can be a bar, outside the corners', async ({
        page,
        laravel,
    }) => {
        await set(laravel, { position: 'bar' });
        await page.goto('/');

        await expect(page.getByTestId('cookie-banner')).toBeVisible();
        await expect(
            page.locator('[data-corner]').getByTestId('cookie-banner'),
        ).toHaveCount(0);
        // Core's corners read it, to sit above the bar while it shows.
        const raised = () =>
            page.evaluate(() =>
                document.documentElement.style.getPropertyValue(
                    '--corner-inset-bottom',
                ),
            );
        await expect.poll(raised).not.toBe('');

        await page.getByTestId('cookie-accept').click();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();
        await expect.poll(raised).toBe('');
    });

    test('always dark reaches the banner', async ({ page, laravel }) => {
        await page.goto('/');
        await expect(page.getByTestId('cookie-banner')).not.toContainClass(
            'dark',
        );

        await set(laravel, { dark: true });
        await page.reload();
        await expect(page.getByTestId('cookie-banner')).toContainClass('dark');
    });

    test('an admin turns a category off and asks everyone again', async ({
        page,
        browser,
        credentials,
        loginAs,
        laravel,
    }) => {
        const visitor = await browser.newContext({ ignoreHTTPSErrors: true });
        const site = await visitor.newPage();
        await site.goto(new URL('/', test.info().project.use.baseURL).href);
        await site.getByTestId('cookie-accept').click();
        await expect(site.getByTestId('cookie-banner')).toBeHidden();

        await loginAs(credentials.admin);
        await page.goto('/admin/cookie-consent-settings');
        await page
            .getByTestId('admin-cookie-categories')
            .locator('[value=marketing]')
            .uncheck();
        await page.getByTestId('admin-cookie-save').click();
        await expect
            .poll(() => stored(laravel, 'disabled_categories'))
            .toEqual(['marketing']);
        await page.getByTestId('admin-cookie-ask-again').click();
        await page.getByTestId('admin-cookie-ask-again-confirm').click();
        await expect.poll(() => stored(laravel, 'version')).toBe(2);

        await site.reload();
        await site.getByTestId('cookie-preferences').click();
        await expect(
            site.getByTestId('cookie-category-analytics'),
        ).toHaveAttribute('data-state', 'unchecked');
        await expect(site.getByTestId('cookie-category-marketing')).toHaveCount(
            0,
        );
        await visitor.close();
    });

    test('turned off, nobody is asked, and it picks up where it was', async ({
        page,
        laravel,
    }) => {
        await set(laravel, { enabled: false });
        await page.goto('/');
        await expect(page.locator('footer')).toBeVisible();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();
        await expect(page.getByTestId('cookie-settings-link')).toBeHidden();

        await set(laravel, { enabled: true });
        await page.reload();
        await page.getByTestId('cookie-accept').click();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();

        await set(laravel, { enabled: false });
        await page.reload();
        await expect(page.locator('footer')).toBeVisible();
        await expect(page.getByTestId('cookie-settings-link')).toBeHidden();

        await set(laravel, { enabled: true });
        await page.reload();
        await expect(page.getByTestId('cookie-settings-link')).toBeVisible();
        await expect(page.getByTestId('cookie-banner')).toBeHidden();
    });

    test('a marked script runs only while its category is allowed', async ({
        page,
    }) => {
        // As an app has them in its <head>.
        const marked = `
            <script type="text/plain" data-cookie-category="analytics" src="/tracker.js"></script>
            <script type="text/plain" data-cookie-category="analytics">window.ran.push(window.ran.includes('tracker') ? 'init' : 'too early')</script>
            <script type="text/plain" data-cookie-category="marketing">window.ran.push('pixel')</script>
            <script type="text/plain" data-cookie-category="analytics marketing">window.ran.push('either')</script>
            <script type="text/plain" data-cookie-category="typo">window.ran.push('typo')</script>`;
        let downloads = 0;
        await page.route('**/tracker.js', async (route) => {
            downloads++;
            // Slow, so that what follows it has the chance to run too early.
            await new Promise((resolve) => setTimeout(resolve, 200));

            return route.fulfill({
                contentType: 'text/javascript',
                body: "window.ran.push('tracker')",
            });
        });
        await page.route('/', async (route) => {
            const response = await route.fetch();
            const html = await response.text();
            await route.fulfill({
                response,
                body: html.replace('</head>', () => `${marked}</head>`),
            });
        });
        await page.addInitScript(() => Object.assign(window, { ran: [] }));
        const ran = () =>
            page.evaluate(() =>
                (window as unknown as { ran: string[] }).ran.toSorted(),
            );
        const allow = async (...categories: string[]) => {
            for (const category of categories) {
                await page.getByTestId(`cookie-category-${category}`).click();
            }
            await page.getByTestId('cookie-save').click();
            await expect(page.getByTestId('cookie-dialog')).toBeHidden();
        };

        await page.goto('/');
        await expect(page.getByTestId('cookie-banner')).toBeVisible();
        await page.getByTestId('cookie-preferences').click();
        expect(await ran()).toEqual([]);
        expect(downloads).toBe(0);

        await allow('analytics');
        await expect.poll(ran).toEqual(['either', 'init', 'tracker']);

        // One more category: only its own script starts, nothing runs twice.
        await page.getByTestId('cookie-settings-link').click();
        await allow('marketing');
        await expect.poll(ran).toEqual(['either', 'init', 'pixel', 'tracker']);

        await page.reload();
        await expect.poll(ran).toEqual(['either', 'init', 'pixel', 'tracker']);

        // Withdrawn: a script can't be unloaded, so the page starts over without it.
        await page.getByTestId('cookie-settings-link').click();
        const reloaded = page.waitForEvent('load');
        await allow('analytics');
        await reloaded;
        await expect.poll(ran).toEqual(['either', 'pixel']);
    });

    test('a marked Google tag loads after the answer, and knows it', async ({
        page,
        laravel,
    }) => {
        const view = await laravel.callFunction<string>(
            String.raw`Illuminate\Support\Facades\Blade::render`,
            ["@include('cookie-consent::google')"],
        );
        const marks =
            'type="text/plain" data-cookie-category="analytics marketing"';
        const tag = `${view}
            <script ${marks} async src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>
            <script ${marks}>gtag('js', new Date(0)); gtag('config', 'G-TEST');</script>`;
        let downloads = 0;
        await page.route('https://www.googletagmanager.com/**', (route) => {
            downloads++;

            return route.fulfill({ contentType: 'text/javascript', body: '' });
        });
        await page.route('/', async (route) => {
            const response = await route.fetch();
            const html = await response.text();
            await route.fulfill({
                response,
                body: html.replace('</head>', () => `${tag}</head>`),
            });
        });
        const commands = () =>
            page.evaluate(() =>
                (
                    window as unknown as { dataLayer: ArrayLike<unknown>[] }
                ).dataLayer.map((command) =>
                    Array.from(command).slice(0, 2).join(' '),
                ),
            );

        await page.goto('/');
        await expect
            .poll(commands)
            .toEqual(['consent default', 'consent update']);
        expect(downloads).toBe(0);

        await page.getByTestId('cookie-accept').click();
        await expect
            .poll(commands)
            .toEqual([
                'consent default',
                'consent update',
                'consent update',
                expect.stringMatching(/^js /),
                'config G-TEST',
            ]);
        await expect.poll(() => downloads).toBe(1);
    });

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
