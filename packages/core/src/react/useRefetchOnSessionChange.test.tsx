// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarketStatus } from '../contracts';
import {
    marketOverviewQuery,
    portfolioQuery,
    stockQuery,
    stocksBySymbolQuery,
    stocksInfiniteQuery
} from '../queries';
import { createFakeClient } from './test/fakeClient';
import { useRefetchOnSessionChange } from './useRefetchOnSessionChange';

const MONDAY_OPEN = Date.UTC(2026, 0, 19, 14, 30);
const closed: MarketStatus = {
    status: 'closed',
    opensAt: '2026-01-19T14:30:00.000Z',
    closesAt: '2026-01-19T21:00:00.000Z',
    sessionDate: '2026-01-16',
    simulated: false
};
const open: MarketStatus = { ...closed, status: 'open', sessionDate: '2026-01-19' };

function setup() {
    const market = vi.fn(async (): Promise<MarketStatus> =>
        Date.now() < MONDAY_OPEN ? closed : open
    );
    const { client, queryClient, wrapper } = createFakeClient({ market });
    const list = stocksInfiniteQuery(client.api, { sort: 'gain' });
    const others = [
        marketOverviewQuery(client.api).queryKey,
        portfolioQuery(client.api).queryKey,
        stockQuery(client.api, 'AAPL').queryKey,
        stocksBySymbolQuery(client.api, ['AAPL']).queryKey
    ];
    const seed = () => {
        queryClient.setQueryData(list.queryKey, {
            pages: Array.from({ length: 9 }, () => ({ items: [], nextCursor: 'next', total: 450 })),
            pageParams: [undefined, ...Array.from({ length: 8 }, (_, index) => `order:${index}`)]
        });
        others.forEach((key) => queryClient.setQueryData<unknown>(key, {}));
    };
    const pages = () => queryClient.getQueryData(list.queryKey)!.pages.length;
    const invalidated = () =>
        [list.queryKey, ...others].map((key) => queryClient.getQueryState(key)!.isInvalidated);
    const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    return { market, wrapper, seed, pages, invalidated, advance };
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(MONDAY_OPEN - 90_000);
});
afterEach(() => vi.useRealTimers());

describe('useRefetchOnSessionChange', () => {
    it('leaves every list alone while the session stays the same', async () => {
        const { market, wrapper, seed, pages, invalidated, advance } = setup();
        renderHook(() => useRefetchOnSessionChange(), { wrapper });
        await advance(0);
        seed();

        await advance(60_100);

        expect(market).toHaveBeenCalledTimes(2);
        expect(pages()).toBe(9);
        expect(invalidated()).toEqual([false, false, false, false, false]);
    });

    it('asks for the status at the open, then restarts deep lists and refetches the rest', async () => {
        const { market, wrapper, seed, pages, invalidated, advance } = setup();
        renderHook(() => useRefetchOnSessionChange(), { wrapper });
        await advance(0);
        seed();

        await advance(60_000);
        await advance(29_999);
        expect(market).toHaveBeenCalledTimes(2);
        expect(pages()).toBe(9);

        await advance(100);

        expect(market).toHaveBeenCalledTimes(3);
        expect(pages()).toBe(1);
        expect(invalidated()).toEqual([true, true, true, true, true]);
    });

    it('does the same when the market closes on the same session date', async () => {
        vi.setSystemTime(MONDAY_OPEN + 60_000);
        const { market, wrapper, seed, pages, invalidated, advance } = setup();
        renderHook(() => useRefetchOnSessionChange(), { wrapper });
        await advance(0);
        seed();
        market.mockResolvedValue({ ...open, status: 'closed' });

        await advance(60_100);

        expect(pages()).toBe(1);
        expect(invalidated()).toEqual([true, true, true, true, true]);
    });
});
