import { describe, expect, it } from 'vitest';
import type { StockPageRequest } from '../api';
import { createMarketApi } from '../api';
import * as reactEntry from './index';
import * as queriesEntry from './queries';
import { marketOverviewQuery, moversQuery, stocksInfiniteQuery } from './queries';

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

describe('market overview query', () => {
    it('refreshes as often as the movers do', () => {
        const overview = marketOverviewQuery(api);

        expect(overview.queryKey).toEqual(['markets', 'overview']);
        expect(overview.refetchInterval).toBe(30_000);
        expect(overview.refetchInterval).toBe(moversQuery(api).refetchInterval);
    });
});

describe('the server-safe queries entry', () => {
    it('exposes the same factories as the react entry', () => {
        const names = Object.keys(queriesEntry) as (keyof typeof queriesEntry)[];

        expect(names).toContain('marketOverviewQuery');
        for (const name of names) expect(reactEntry[name]).toBe(queriesEntry[name]);
    });
});
