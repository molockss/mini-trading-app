import type { APIRequestContext, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { marketSocketUrl, marketUrl } from './servers';

const PRICE = /\$[\d,]+\.\d{2}/g;
const SILENCE_BEFORE_RECONNECT_MS = 30_000;
const SETTLE_FRAMES = 45;
const NAVIGATION_SETTLE_MS = 3_000;
const MAX_WINDOWED_ROWS = 40;
const SCROLLED_ROWS = 150;
const BELOW_TOP_BAR_Y = 120;
const VIEWPORTS = [
    { width: 1280, height: 800 },
    { width: 375, height: 667 }
];
const ROUTES = [
    '/',
    '/markets',
    '/markets/all',
    '/markets/all?q=a',
    '/markets/all?view=watchlist',
    '/stocks/AAPL',
    '/settings'
];

const pauseFeed = (request: APIRequestContext, feedPaused: boolean) =>
    request.post(`${marketUrl}/api/chaos`, { data: { feedPaused } });

async function shownPrices(page: Page): Promise<string> {
    const rows = await page.getByRole('region', { name: 'Top movers' }).innerText();
    return (rows.match(PRICE) ?? []).join(' ');
}

async function expectPricesToMove(page: Page) {
    const before = await shownPrices(page);
    await expect.poll(() => shownPrices(page), { timeout: 20_000 }).not.toBe(before);
}

function scrollAfterFrames(page: Page, frames: number): Promise<number> {
    return page.evaluate(
        (remaining) =>
            new Promise<number>((resolve) => {
                const wait = (left: number) =>
                    left === 0
                        ? resolve(Math.round(window.scrollY))
                        : requestAnimationFrame(() => wait(left - 1));
                wait(remaining);
            }),
        frames
    );
}

const cspViolations: string[] = [];

test.beforeEach(({ page }) => {
    cspViolations.length = 0;
    page.on('console', (message) => {
        if (message.text().includes('Content Security Policy')) cspViolations.push(message.text());
    });
});

test.afterEach(async ({ request }) => {
    await pauseFeed(request, false);
    expect(cspViolations).toEqual([]);
});

test('every page is sent with the security headers', async ({ request }) => {
    const headers = (await request.get('/markets')).headers();
    const policy = headers['content-security-policy'] ?? '';

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toMatch(/script-src 'self' 'nonce-[\w+/=-]+' 'sha256-[\w+/=]+'(;|$)/);
    expect(policy).toContain(
        `connect-src 'self' ${marketUrl} ${marketSocketUrl.replace('/ws', '')}`
    );
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();
});

test('prices tick, every page admits a stalled feed, and the warning goes when it returns', async ({
    page,
    request
}) => {
    const paused = page.getByText(/^Prices paused at /);

    await page.goto('/markets');
    await expect(page.getByRole('listitem').first()).toContainText(PRICE);
    await expect(page.getByRole('button', { name: /^Market open/ })).toBeVisible();
    await expect(paused).toBeHidden();
    await expectPricesToMove(page);

    await pauseFeed(request, true);
    await expect(paused).toBeVisible({ timeout: SILENCE_BEFORE_RECONNECT_MS });

    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Portfolio value' })).toBeVisible();
    await page.waitForTimeout(NAVIGATION_SETTLE_MS);
    await expect(paused).toBeVisible();

    await page.getByRole('link', { name: 'Markets', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Top movers' })).toBeVisible();
    await page.waitForTimeout(NAVIGATION_SETTLE_MS);
    await expect(paused).toBeVisible();

    await pauseFeed(request, false);
    await expect(paused).toBeHidden({ timeout: SILENCE_BEFORE_RECONNECT_MS });
    await expectPricesToMove(page);
});

test('discovery arrives from the server with real prices and leads into the full list', async ({
    page,
    request
}) => {
    const html = await (await request.get('/markets')).text();
    expect(html).toContain('Top movers');
    expect(html.match(PRICE)?.length).toBeGreaterThan(0);

    await page.goto('/markets');
    await page.getByRole('link', { name: /^Technology/ }).click();
    await expect(page).toHaveURL(/\/markets\/all\?sector=technology$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Technology');
    await expect(page.getByRole('listitem').first()).toContainText(PRICE);

    await expect(page.getByRole('combobox', { name: 'Sort' })).toBeHidden();
    await page.getByRole('button', { name: 'Change', exact: true }).click();
    await expect(page).toHaveURL(/sector=technology&sort=gain$/);
    await page.getByRole('button', { name: 'Change, sorted highest first' }).click();
    await expect(page).toHaveURL(/sector=technology&sort=drop$/);
});

test('home draws the portfolio chart and follows the chosen period', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Portfolio value' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Portfolio value, today' })).toBeVisible();

    await page.getByRole('radio', { name: 'past month' }).click();

    await expect(page).toHaveURL(/\?period=1M$/);
    await expect(page.getByRole('img', { name: 'Portfolio value, past month' })).toBeVisible();
});

test('searching a ticker opens the stock and remembers it', async ({ page }) => {
    await page.goto('/markets');
    const search = page.getByRole('combobox', { name: 'Search stocks' });

    await search.fill('AAPL');
    await expect(page.getByRole('option').first()).toContainText('Apple');
    await search.press('ArrowDown');
    await search.press('Enter');

    await expect(page).toHaveURL(/\/stocks\/AAPL$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Apple');

    await page.goBack();
    await search.fill('');
    await search.focus();
    await expect(page.getByRole('listbox', { name: 'Recent' }).getByRole('option')).toContainText([
        'AAPL'
    ]);
});

test('the new investor preview empties Home until it is switched off again', async ({ page }) => {
    const preview = page.getByRole('switch', { name: 'Show Home as a new investor' });
    const holdings = page.getByRole('region', { name: 'Holdings' });
    const suggested = page.getByRole('region', { name: 'Most traded today, to start with' });

    await page.goto('/');
    await expect(holdings.getByRole('listitem').first()).toBeVisible();

    await page.getByRole('link', { name: 'Settings' }).click();
    await preview.click();
    await expect(preview).toBeChecked();

    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(page.getByText('$0.00', { exact: true })).toBeVisible();
    await expect(page.getByText('Nothing invested yet')).toBeVisible();
    await expect(holdings).toBeHidden();
    await expect(suggested.getByRole('listitem')).toHaveCount(5);

    const star = suggested.getByRole('listitem').first().getByRole('button');
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Added to watchlist')).toBeVisible();
    await expect(suggested.getByRole('listitem')).toHaveCount(5);

    await page.reload();
    await expect(page.getByText('$0.00', { exact: true })).toBeVisible();
    await expect(
        page.getByRole('region', { name: 'You follow' }).getByRole('listitem')
    ).toHaveCount(1);

    await page.getByRole('link', { name: 'Settings' }).click();
    await preview.click();
    await expect(preview).not.toBeChecked();

    await page.getByRole('link', { name: 'Home', exact: true }).click();
    await expect(holdings.getByRole('listitem').first()).toBeVisible();
    await expect(page.getByText('Nothing invested yet')).toBeHidden();
});

test('a long list keeps only the rows near the viewport mounted while it scrolls', async ({
    page
}) => {
    const rows = page.getByRole('main').getByRole('listitem');
    const rowBelowTopBar = () =>
        page.evaluate((y) => {
            const list = document.querySelector('main ul');
            const row = list?.querySelector('li[aria-posinset]');
            if (!list || !(row instanceof HTMLElement)) return undefined;
            const { left, top } = list.getBoundingClientRect();
            const shown = document.elementFromPoint(left + 40, y)?.closest('li[aria-posinset]');
            return {
                expected: Math.floor((y - top) / row.offsetHeight) + 1,
                shown: Number(shown?.getAttribute('aria-posinset'))
            };
        }, BELOW_TOP_BAR_Y);

    await page.goto('/markets/all');
    await expect(rows.first()).toHaveAttribute('aria-posinset', '1');
    const listSize = Number(await rows.first().getAttribute('aria-setsize'));
    expect(listSize).toBeGreaterThan(SCROLLED_ROWS);

    await page.mouse.move(640, 400);
    await expect(async () => {
        await page.mouse.wheel(0, 2_000);
        expect(Number(await rows.first().getAttribute('aria-posinset'))).toBeGreaterThan(
            SCROLLED_ROWS
        );
    }).toPass();

    expect(await rows.count()).toBeLessThanOrEqual(MAX_WINDOWED_ROWS);
    const top = await rowBelowTopBar();
    expect(top?.shown).toBeGreaterThan(SCROLLED_ROWS);
    expect(top?.shown).toBe(top?.expected);
    await expect(rows.first()).toContainText(PRICE);
});

for (const viewport of VIEWPORTS) {
    test(`no page scrolls or takes focus by itself at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);

        for (const route of ROUTES) {
            await page.goto(route, { waitUntil: 'networkidle' });
            expect(await scrollAfterFrames(page, SETTLE_FRAMES), route).toBe(0);
            expect(await page.evaluate(() => document.activeElement?.tagName), route).toBe('BODY');

            const middle = await page.evaluate(() => {
                const top = Math.floor(
                    (document.documentElement.scrollHeight - window.innerHeight) / 2
                );
                window.scrollTo(0, top);
                return Math.round(window.scrollY);
            });
            expect(await scrollAfterFrames(page, SETTLE_FRAMES), route).toBe(middle);
        }
    });
}
