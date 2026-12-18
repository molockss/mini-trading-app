import { screen, waitFor } from '@testing-library/react';
import type { StockSummary } from '@trading/core';
import type * as LiveRows from '@/lib/liveRows';
import { expect, it, vi } from 'vitest';
import HomeScreen from '@/app/(tabs)/index';
import WatchlistScreen from '@/app/(tabs)/watchlist';
import { marketOverview, marketStatus, stock, stockPage } from './fixtures';
import { renderWithMarket } from './renderWithMarket';

const renders = new Map<string, number>();

vi.mock('@/lib/liveRows', async (original) => {
    const actual = await original<typeof LiveRows>();
    return {
        ...actual,
        useRowPrice: (row: StockSummary) => {
            renders.set(row.symbol, (renders.get(row.symbol) ?? 0) + 1);
            return actual.useRowPrice(row);
        }
    };
});

const apple = stock({ symbol: 'AAPL', name: 'Apple', price: 20_000 });
const nvidia = stock({ symbol: 'NVDA', name: 'NVIDIA', price: 10_000 });

function respond(path: string) {
    if (path === '/api/portfolio') {
        return {
            holdings: [
                { symbol: 'AAPL', quantity: 2_000_000, averageCost: 15_000 },
                { symbol: 'NVDA', quantity: 1_000_000, averageCost: 12_000 }
            ]
        };
    }
    if (path === '/api/market') return marketStatus();
    if (path === '/api/markets/overview') return marketOverview();
    if (path === '/api/stocks?symbols=AAPL,NVDA') return stockPage([apple, nvidia]);
    return undefined;
}

function rendersAfterTick(tick: (symbol: string, price: number, ts: number) => void) {
    const before = new Map(renders);
    tick('NVDA', 11_000, nvidia.updatedAt + 1);
    return {
        apple: renders.get('AAPL')! - before.get('AAPL')!,
        nvidia: renders.get('NVDA')! - before.get('NVDA')!
    };
}

it('re-renders only the holding whose price ticked', async () => {
    const { tick, queryClient } = renderWithMarket(<HomeScreen />, { respond });
    await screen.findByRole('link', { name: 'NVIDIA, 1 share, $100.00' });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(rendersAfterTick(tick)).toEqual({ apple: 0, nvidia: 1 });
    expect(screen.getByRole('link', { name: 'NVIDIA, 1 share, $110.00' })).toBeTruthy();
});

it('re-renders only the stock row whose price ticked', async () => {
    const { tick, queryClient } = renderWithMarket(<WatchlistScreen />, {
        respond,
        watchlist: ['AAPL', 'NVDA']
    });
    await screen.findByRole('link', { name: /^NVIDIA, NVDA, \$100.00/ });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(rendersAfterTick(tick)).toEqual({ apple: 0, nvidia: 1 });
    expect(screen.getByRole('link', { name: /^NVIDIA, NVDA, \$110.00/ })).toBeTruthy();
});
