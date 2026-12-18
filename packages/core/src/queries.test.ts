import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StockPageRequest } from './api';
import { createMarketApi } from './api';
import type { MarketStatus } from './contracts';
import {
    marketOverviewQuery,
    marketStatusQuery,
    stockSearchQuery,
    stocksInfiniteQuery
} from './queries';

const api = createMarketApi('http://api', () => Promise.reject(new Error('offline')));

describe('stock list query', () => {
    it('gives the string form and the options form the same key', () => {
        expect(stocksInfiniteQuery(api, ' apple ').queryKey).toEqual(
            stocksInfiniteQuery(api, { q: 'apple' }).queryKey
        );
        expect(stocksInfiniteQuery(api).queryKey).toEqual(stocksInfiniteQuery(api, {}).queryKey);
    });

    it('keys on search, sort and sector whatever order they are given in', () => {
        const first = stocksInfiniteQuery(api, { sector: 'energy', sort: 'gain', q: 'a' });
        const second = stocksInfiniteQuery(api, { q: 'a', sort: 'gain', sector: 'energy' });

        expect(first.queryKey).toEqual(['stocks', 'list', 'a', 'gain', 'energy']);
        expect(second.queryKey).toEqual(first.queryKey);
        expect(stocksInfiniteQuery(api, { sort: 'drop' }).queryKey).not.toEqual(
            stocksInfiniteQuery(api, { sort: 'gain' }).queryKey
        );
    });

    it('asks the server for the filtered page and follows its cursor', async () => {
        const requests: StockPageRequest[] = [];
        const recording = {
            ...api,
            stocks: (request: StockPageRequest = {}) => {
                requests.push(request);
                return Promise.resolve({ items: [], nextCursor: 'next', total: 0 });
            }
        };
        const options = stocksInfiniteQuery(recording, { q: ' a ', sort: 'active' });
        const context = { pageParam: 'abc', signal: new AbortController().signal };

        const page = await (options.queryFn as (context: object) => Promise<unknown>)(context);

        expect(requests).toEqual([{ q: 'a', sort: 'active', sector: undefined, cursor: 'abc' }]);
        expect(options.getNextPageParam(page as never, [], undefined, [])).toBe('next');
        expect(
            options.getNextPageParam({ items: [], nextCursor: null, total: 0 }, [], undefined, [])
        ).toBeUndefined();
    });
});

describe('stock search query', () => {
    it('asks for one unpaged page under a key of its own', async () => {
        const requests: StockPageRequest[] = [];
        const recording = {
            ...api,
            stocks: (request: StockPageRequest = {}) => {
                requests.push(request);
                return Promise.resolve({ items: [], nextCursor: null, total: 0 });
            }
        };
        const options = stockSearchQuery(recording, ' app ', 6);

        await (options.queryFn as (context: object) => Promise<unknown>)({
            signal: new AbortController().signal
        });

        expect(requests).toEqual([{ q: 'app', limit: 6, paged: false }]);
        expect(options.queryKey).toEqual(['stocks', 'search', 'app', 6]);
        expect(options.queryKey).not.toEqual(stocksInfiniteQuery(api, 'app').queryKey);
    });
});

describe('market overview query', () => {
    it('refreshes every half minute', () => {
        const overview = marketOverviewQuery(api);

        expect(overview.queryKey).toEqual(['markets', 'overview']);
        expect(overview.refetchInterval).toBe(30_000);
    });
});

describe('market status query', () => {
    const status: MarketStatus = {
        status: 'closed',
        opensAt: '2026-01-19T14:30:00.000Z',
        closesAt: '2026-01-19T21:00:00.000Z',
        sessionDate: '2026-01-16',
        simulated: false
    };
    const interval = marketStatusQuery(api).refetchInterval as (query: object) => number;

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('checks again every minute, and at the open or close when that comes sooner', () => {
        vi.setSystemTime(Date.UTC(2026, 0, 19, 12));
        expect(interval({ state: { data: undefined } })).toBe(60_000);
        expect(interval({ state: { data: status } })).toBe(60_000);

        vi.setSystemTime(Date.UTC(2026, 0, 19, 14, 29, 40));
        expect(interval({ state: { data: status } })).toBe(20_000);

        vi.setSystemTime(Date.UTC(2026, 0, 19, 20, 59, 48));
        expect(interval({ state: { data: { ...status, status: 'open' } } })).toBe(12_000);
    });
});
