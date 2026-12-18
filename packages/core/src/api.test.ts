import { describe, expect, it } from 'vitest';
import { ApiError, createMarketApi } from './api';

const stock = {
    symbol: 'AAPL',
    name: 'Apple',
    exchange: 'NASDAQ',
    sector: 'technology',
    currency: 'USD',
    price: 25_473,
    previousClose: 25_000,
    marketCap: 384_642_300_000_000,
    volume: 48_000_000,
    sparkline: [25_000, 25_473],
    updatedAt: 1
};

function setup(body: unknown, status = 200) {
    const urls: string[] = [];
    const api = createMarketApi('http://api', (url) => {
        urls.push(url);
        return Promise.resolve(new Response(JSON.stringify(body), { status }));
    });
    return { api, urls };
}

describe('market api', () => {
    it('asks for a page with the search, cursor and limit it was given', async () => {
        const { api, urls } = setup({ items: [stock], nextCursor: 'AAPL', total: 2 });

        const page = await api.stocks({ q: '  app ', cursor: 'MSFT', limit: 25 });

        expect(urls).toEqual(['http://api/api/stocks?q=app&cursor=MSFT&limit=25']);
        expect(page.nextCursor).toBe('AAPL');
    });

    it('asks for a sorted, sector-filtered page', async () => {
        const { api, urls } = setup({ items: [], nextCursor: null, total: 0 });

        await api.stocks({ sort: 'marketCap', sector: 'financials' });

        expect(urls).toEqual(['http://api/api/stocks?sort=marketCap&sector=financials']);
    });

    it('asks for a first page with no cursor behind it only when told to', async () => {
        const { api, urls } = setup({ items: [stock], nextCursor: null, total: 9 });

        await api.stocks({ q: 'app', limit: 6, paged: false });
        await api.stocks({ q: 'app', limit: 6, paged: true });

        expect(urls).toEqual([
            'http://api/api/stocks?q=app&limit=6&paged=0',
            'http://api/api/stocks?q=app&limit=6'
        ]);
    });

    it('fetches the markets overview', async () => {
        const overview = {
            gainers: [stock],
            losers: [],
            mostActive: [stock],
            sectors: [{ id: 'technology', count: 1 }],
            total: 1,
            asOf: '2026-12-18T15:00:00.000Z'
        };
        const { api, urls } = setup(overview);

        expect(await api.overview()).toEqual(overview);
        expect(urls).toEqual(['http://api/api/markets/overview']);
    });

    it('rejects an overview with a sector it does not know', async () => {
        const { api } = setup({
            gainers: [],
            losers: [],
            mostActive: [],
            sectors: [{ id: 'crypto', count: 3 }],
            total: 3,
            asOf: '2026-12-18T15:00:00.000Z'
        });

        await expect(api.overview()).rejects.toThrow();
    });

    it('fetches specific symbols in batches the server accepts', async () => {
        const { api, urls } = setup({ items: [stock], nextCursor: null, total: 1 });
        const symbols = Array.from({ length: 150 }, (_, index) => `S${index}`);

        const stocks = await api.stocksBySymbol(symbols);

        expect(urls).toHaveLength(2);
        expect(urls[0]!.split(',')).toHaveLength(100);
        expect(stocks).toHaveLength(2);
    });

    it('makes no request for an empty symbol list', async () => {
        const { api, urls } = setup({});

        expect(await api.stocksBySymbol([])).toEqual([]);
        expect(urls).toEqual([]);
    });

    it('rejects a response that does not match the contract', async () => {
        const { api } = setup({ items: [{ ...stock, price: 254.73 }], nextCursor: null, total: 1 });

        await expect(api.stocks()).rejects.toThrow();
    });

    it('turns a failed response into an ApiError with the status', async () => {
        const { api } = setup({ error: 'Injected failure' }, 503);

        const failure = await api.market().catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(ApiError);
        expect(failure).toMatchObject({ status: 503 });
    });
});
