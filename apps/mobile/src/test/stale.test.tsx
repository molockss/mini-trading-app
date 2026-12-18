import { act, screen, within } from '@testing-library/react';
import { useLivePrice } from '@trading/core/react';
import { darkColors, lightColors } from '@trading/tokens';
import { afterEach, expect, it, vi } from 'vitest';
import WatchlistScreen from '@/app/(tabs)/watchlist';
import SettingsScreen from '@/app/settings';
import StockScreen from '@/app/stocks/[symbol]';
import { marketOverview, marketStatus, stock, stockDetail, stockPage } from './fixtures';
import { AppLocaleProvider } from '@/lib/locale';
import { renderWithMarket } from './renderWithMarket';
import { setParams } from './router';

const apple = stock({ symbol: 'AAPL', name: 'Apple', price: 20_000, previousClose: 19_000 });

function respond(path: string) {
    if (path === '/api/market') return marketStatus();
    if (path === '/api/markets/overview') return marketOverview();
    if (path === '/api/portfolio') return { holdings: [] };
    if (path === '/api/stocks?symbols=AAPL') return stockPage([apple]);
    if (path === '/api/stocks/AAPL') return stockDetail(apple);
    return undefined;
}

function colors(row: HTMLElement) {
    const texts = [...row.querySelectorAll('[data-color]')].map((node) =>
        node.getAttribute('data-color')
    );
    return { texts, line: row.querySelector('path')?.getAttribute('stroke') };
}

afterEach(() => {
    vi.useRealTimers();
});

it('shows the paused strip in place of the connection chip when the feed drops', async () => {
    const { tick, dropConnection } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL']
    });
    await screen.findByRole('link', { name: /^Apple, AAPL/ });
    tick('AAPL', 20_100, Date.now());
    expect(screen.queryByRole('alert')).toBeNull();

    dropConnection();

    const strip = screen.getByRole('alert');
    expect(within(strip).getByText(/^Prices paused at \d/)).toBeTruthy();
    expect(within(strip).getByText('Reconnecting\u2026')).toBeTruthy();
    expect(screen.getAllByText(/Reconnecting/)).toHaveLength(1);
});

it('greys the price, change and sparkline of a row while stale', async () => {
    const { tick, dropConnection } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL']
    });
    const row = () => screen.getByRole('link', { name: /^Apple, AAPL/ });
    await screen.findByRole('link', { name: /^Apple, AAPL/ });
    tick('AAPL', 20_100, Date.now());

    const live = colors(row());
    expect(live.texts).toContain(lightColors.positive);
    expect(live.line).toBe(lightColors.positive);

    dropConnection();

    const stale = colors(row());
    expect(stale.texts).not.toContain(lightColors.positive);
    expect(stale.texts.filter((color) => color === lightColors.stale)).toHaveLength(2);
    expect(stale.line).toBe(lightColors.stale);
    expect(within(row()).getByText(/\u25B2/)).toBeTruthy();
    expect(darkColors.stale).not.toBe(darkColors.positive);
});

it('says the stock price is not live under the big price', async () => {
    setParams({ symbol: 'AAPL' });
    const { tick, dropConnection } = renderWithMarket(<StockScreen />, { respond });
    await screen.findByRole('heading', { name: 'Apple' });
    tick('AAPL', 20_100, Date.now());
    expect(screen.queryByText(/Not live/)).toBeNull();

    dropConnection();

    const note = screen.getByText(/^As of \d.*\. Not live\. Reconnecting\u2026$/);
    expect(note.getAttribute('data-color')).toBe(lightColors.warning);
    expect(screen.getByRole('alert')).toBeTruthy();
});

it('says not live without a time when the feed never delivered a frame', async () => {
    const { dropConnection } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL'],
        feedDown: true
    });
    await screen.findByRole('link', { name: /^Apple, AAPL/ });

    dropConnection();

    const strip = screen.getByRole('alert');
    expect(within(strip).getByText('Not live.')).toBeTruthy();
    expect(within(strip).getByText('Reconnecting\u2026')).toBeTruthy();
    expect(strip.textContent).not.toMatch(/paused at|As of/);
});

it('says back live for a moment once the feed returns, then clears the strip', async () => {
    const { tick, dropConnection, restoreConnection } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL']
    });
    await screen.findByRole('link', { name: /^Apple, AAPL/ });
    tick('AAPL', 20_100, Date.now());

    vi.useFakeTimers();
    dropConnection();
    act(() => {
        vi.advanceTimersByTime(500);
    });
    restoreConnection();

    expect(within(screen.getByRole('alert')).getByText('Back live')).toBeTruthy();
    expect(screen.queryByText(/paused at/)).toBeNull();

    act(() => {
        vi.advanceTimersByTime(999);
    });
    expect(screen.queryByRole('alert')).not.toBeNull();

    act(() => {
        vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('alert')).toBeNull();
});

function OpenTab() {
    useLivePrice('AAPL', { price: 20_000, ts: 0 }, true);
    return null;
}

it('shows the strip on Settings while reconnecting', async () => {
    const { tick, dropConnection } = renderWithMarket(
        <AppLocaleProvider>
            <OpenTab />
            <SettingsScreen />
        </AppLocaleProvider>,
        { respond }
    );
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.queryByRole('alert')).toBeNull();
    tick('AAPL', 20_100, Date.now());

    dropConnection();

    const strip = screen.getByRole('alert');
    expect(within(strip).getByText(/^Prices paused at \d/)).toBeTruthy();
    expect(within(strip).getByText('Reconnecting\u2026')).toBeTruthy();
});
