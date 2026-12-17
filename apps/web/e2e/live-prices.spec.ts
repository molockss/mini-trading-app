import type { APIRequestContext, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { marketUrl } from './servers';

const PRICE = /\$[\d,]+\.\d{2}/g;
const SILENCE_BEFORE_RECONNECT_MS = 30_000;
const SETTLE_FRAMES = 45;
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

test.afterEach(({ request }) => pauseFeed(request, false));

test('prices tick, the page admits a stalled feed, and recovers when it returns', async ({
    page,
    request
}) => {
    const connection = page.getByRole('main').getByRole('status');

    await page.goto('/markets');
    await expect(page.getByRole('listitem').first()).toContainText(PRICE);
    await expect(connection).toHaveText('Live');
    await expectPricesToMove(page);

    await pauseFeed(request, true);
    await expect(connection).toHaveText('Reconnecting', { timeout: SILENCE_BEFORE_RECONNECT_MS });

    await pauseFeed(request, false);
    await expect(connection).toHaveText('Live', { timeout: SILENCE_BEFORE_RECONNECT_MS });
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

    await page.getByRole('combobox', { name: 'Sort' }).selectOption('Biggest gain');
    await expect(page).toHaveURL(/sector=technology&sort=gain$/);
});

test('home draws the portfolio chart and follows the chosen period', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Portfolio value' })).toBeVisible();
    await expect(
        page.getByRole('img', { name: 'Portfolio value over the past day' })
    ).toBeVisible();

    await page.getByRole('radio', { name: 'past month' }).click();

    await expect(page).toHaveURL(/\?period=1M$/);
    await expect(
        page.getByRole('img', { name: 'Portfolio value over the past month' })
    ).toBeVisible();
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
    const suggested = page.getByRole('region', { name: 'Most active today, to start with' });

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
