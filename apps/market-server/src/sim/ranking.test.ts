import type { StockSummary } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { createStocks } from '../syntheticStocks';
import { Market } from './market';
import { SEARCH_RANKS, editDistance, searchRank, sortByKeys, typoDistance } from './ranking';

describe('search rank', () => {
    it.each([
        ['aapl', 'aapl', 'apple', SEARCH_RANKS.exactTicker],
        ['aa', 'aapl', 'apple', SEARCH_RANKS.prefix],
        ['app', 'aapl', 'apple', SEARCH_RANKS.prefix],
        ['micro', 'msft', 'microsoft', SEARCH_RANKS.prefix],
        ['micro', 'amd', 'advanced micro devices', SEARCH_RANKS.wordPrefix],
        ['cola', 'ko', 'coca-cola', SEARCH_RANKS.wordPrefix],
        ['soft', 'msft', 'microsoft', SEARCH_RANKS.substring],
        ['sf', 'msft', 'microsoft', SEARCH_RANKS.substring],
        ['micro devices', 'amd', 'advanced micro devices', SEARCH_RANKS.substring]
    ])('ranks "%s" against %s / %s as %i', (needle, symbol, name, rank) => {
        expect(searchRank(needle, symbol, name)).toBe(rank);
    });

    it('does not match across the ticker and the name', () => {
        expect(searchRank('l a', 'aapl', 'apple')).toBeUndefined();
        expect(searchRank('zzz', 'aapl', 'apple')).toBeUndefined();
    });
});

describe('sort by keys', () => {
    it('orders by the first key and breaks ties with the next', () => {
        const rows = [
            { id: 'b', score: 2 },
            { id: 'c', score: 1 },
            { id: 'a', score: 2 }
        ];
        const sorted = sortByKeys(rows, (row) => [-row.score, row.id]);

        expect(sorted.map((row) => row.id)).toEqual(['a', 'b', 'c']);
        expect(rows.map((row) => row.id)).toEqual(['b', 'c', 'a']);
    });
});

describe('ranked search over 5,000 stocks', () => {
    const market = new Market({
        stocks: createStocks(5_000, 'test'),
        now: () => Date.UTC(2026, 0, 15, 15),
        seed: 'test'
    });
    const search = (q: string, limit = 100) => market.page({ q, limit })!;
    const symbols = (q: string) => search(q).items.map((item) => item.symbol);
    const rankOf = (q: string, item: StockSummary) =>
        searchRank(q, item.symbol.toLowerCase(), item.name.toLowerCase())!;

    it('typing "a" leads with the largest companies whose ticker or name starts with A', () => {
        const page = search('a');

        expect(page.items.slice(0, 3).map((item) => item.symbol)).toEqual([
            'GOOGL',
            'AAPL',
            'AMZN'
        ]);
        expect(
            page.items.every((item) => item.symbol.startsWith('A') || item.name.startsWith('A'))
        ).toBe(true);
        expect(page.total).toBeGreaterThan(1_000);
    });

    it('typing "ap" puts Apple above smaller companies whose ticker starts with AP', () => {
        expect(search('ap').items[0]?.symbol).toBe('AAPL');
    });

    it('typing "aa" keeps Apple first among tickers that start with AA', () => {
        const page = search('aa');
        const prefixed = page.items.filter((item) => item.symbol.startsWith('AA'));

        expect(page.items[0]!.symbol).toBe('AAPL');
        expect(prefixed.length).toBeGreaterThan(1);
        expect(page.items.slice(0, prefixed.length)).toEqual(prefixed);
    });

    it('typing "aapl" puts the exact ticker first', () => {
        expect(symbols('aapl')[0]).toBe('AAPL');
        expect(symbols('  AAPL  ')[0]).toBe('AAPL');
    });

    it('typing "micro" finds Microsoft by name, then a company with Micro as a later word', () => {
        expect(symbols('micro')).toEqual(['MSFT', 'AMD']);
    });

    it('typing "coca" or "cola" finds Coca-Cola', () => {
        expect(symbols('coca')).toEqual(['KO']);
        expect(symbols('cola')).toEqual(['KO']);
    });

    it('puts an exact one-letter ticker above bigger companies that merely start with it', () => {
        const page = search('v');

        expect(page.items[0]!.symbol).toBe('V');
        expect(page.items[1]!.symbol.startsWith('V')).toBe(true);
    });

    it('orders a whole result by rank, then by market cap', () => {
        const all: StockSummary[] = [];
        let cursor: string | undefined;
        do {
            const page = market.page({ q: 'co', limit: 100, cursor })!;
            all.push(...page.items);
            cursor = page.nextCursor ?? undefined;
        } while (cursor);

        const keys = all.map((item) => [rankOf('co', item), -item.marketCap] as const);
        const ordered = keys.every((key, index) => {
            const previous = keys[index - 1];
            return (
                !previous ||
                previous[0] < key[0] ||
                (previous[0] === key[0] && previous[1] <= key[1])
            );
        });

        expect(ordered).toBe(true);
        expect(new Set(keys.map((key) => key[0])).size).toBeGreaterThan(2);
        expect(new Set(all.map((item) => item.symbol)).size).toBe(all.length);
    });

    it('lets an explicit sort replace the ranking', () => {
        const names = market
            .page({ q: 'a', sort: 'name', limit: 100 })!
            .items.map((item) => item.name.toLowerCase());

        expect(names).toEqual([...names].sort());
        expect(names[0]).not.toBe('apple');
    });

    it('searches inside a sector', () => {
        const page = market.page({ q: 'a', sector: 'financials', limit: 100 })!;

        expect(page.total).toBeGreaterThan(0);
        expect(page.items.every((item) => item.sector === 'financials')).toBe(true);
    });
});

describe('typo distance', () => {
    it('counts the edits between two words', () => {
        expect(editDistance('aple', 'apple')).toBe(1);
        expect(editDistance('microsfot', 'microsoft')).toBe(2);
        expect(editDistance('tesla', 'tesla')).toBe(0);
        expect(editDistance('', 'abc')).toBe(3);
    });

    it('allows one slip in a short word, two in a longer one and none in a fragment', () => {
        expect(typoDistance('aple', 'aapl', 'apple')).toBe(1);
        expect(typoDistance('nvidai', 'nvda', 'nvidia')).toBe(2);
        expect(typoDistance('appel', 'aapl', 'apple')).toBe(2);
        expect(typoDistance('aplx', 'aapl', 'apple')).toBeUndefined();
        expect(typoDistance('ap', 'aapl', 'apple')).toBeUndefined();
    });

    it('matches a ticker or any word of the name, but only on the same first letter', () => {
        expect(typoDistance('platfroms', 'meta', 'meta platforms')).toBe(2);
        expect(typoDistance('mxft', 'msft', 'microsoft')).toBe(1);
        expect(typoDistance('bpple', 'aapl', 'apple')).toBeUndefined();
    });
});

describe('search suggestion', () => {
    const stocks = createStocks(5_000, 'test');
    const market = new Market({ stocks, now: () => Date.UTC(2026, 0, 15, 15), seed: 'test' });
    const curated = new Market({ stocks: createStocks(20, 'test'), seed: 'test' });
    const suggestionFor = (q: string, listed = market) =>
        listed.page({ q, limit: 10, paged: false })!;

    it('offers the closest name when a search finds nothing', () => {
        expect(suggestionFor('aple', curated)).toMatchObject({ total: 0, suggestion: 'Apple' });
        expect(suggestionFor('Microsfot', curated).suggestion).toBe('Microsoft');
        expect(suggestionFor('nvdia', curated).suggestion).toBe('NVIDIA');
        expect(suggestionFor('mxft', curated).suggestion).toBe('Microsoft');
    });

    it('offers a name that the same search then finds', () => {
        for (const q of ['aple', 'tesal', 'netflx', 'coinbsae']) {
            const { suggestion } = suggestionFor(q, curated);
            expect(suggestionFor(suggestion!, curated).total).toBeGreaterThan(0);
        }
    });

    it('prefers the closest match, then the larger company', () => {
        const typo = suggestionFor('sofware').suggestion!;
        const sameWord = market.page({ q: 'software', sort: 'marketCap', limit: 1 })!.items[0]!;

        expect(typo).toBe(sameWord.name);
    });

    it('offers nothing when results exist, nothing is close or the sector has no such stock', () => {
        expect(suggestionFor('apple')).not.toHaveProperty('suggestion');
        expect(suggestionFor('aple').total).toBeGreaterThan(0);
        expect(suggestionFor('aple')).not.toHaveProperty('suggestion');
        expect(suggestionFor('zzzzqqq')).not.toHaveProperty('suggestion');
        expect(suggestionFor('xq', curated)).not.toHaveProperty('suggestion');
        expect(market.page({ q: 'aple', sector: 'energy', limit: 10 })).not.toHaveProperty(
            'suggestion'
        );
    });
});
