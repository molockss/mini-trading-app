import { act, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import WatchlistScreen from '@/app/(tabs)/watchlist';
import { marketOverview, marketStatus, stock, stockPage } from './fixtures';
import { renderWithMarket } from './renderWithMarket';
import { setFocused } from './router';

const apple = stock({ symbol: 'AAPL', name: 'Apple' });
const nvidia = stock({ symbol: 'NVDA', name: 'NVIDIA' });

function respond(path: string) {
    if (path === '/api/market') return marketStatus();
    if (path === '/api/markets/overview') return marketOverview();
    if (path === '/api/stocks?symbols=AAPL,NVDA') return stockPage([apple, nvidia]);
    return undefined;
}

it('holds row subscriptions only while the screen is focused', async () => {
    const { heldSymbols, counts } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL', 'NVDA']
    });
    await screen.findByRole('link', { name: /^NVIDIA, NVDA/ });
    expect(heldSymbols()).toEqual(['AAPL', 'NVDA']);
    expect(counts).toEqual({ subscribed: 2, released: 0 });

    act(() => setFocused(false));
    expect(heldSymbols()).toEqual([]);
    expect(counts).toEqual({ subscribed: 2, released: 2 });
    expect(screen.getByRole('link', { name: /^NVIDIA, NVDA/ })).toBeTruthy();

    act(() => setFocused(true));
    expect(heldSymbols()).toEqual(['AAPL', 'NVDA']);
    expect(counts).toEqual({ subscribed: 4, released: 2 });
});
