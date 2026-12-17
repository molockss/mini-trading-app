import type { MarketOverview, StockSummary } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { MAX_SUGGESTIONS, starterStocks, suggestedStocks } from './movers';

function stock(symbol: string): StockSummary {
    return {
        symbol,
        name: symbol,
        exchange: 'NASDAQ',
        sector: 'technology',
        currency: 'USD',
        price: 100,
        previousClose: 100,
        marketCap: 100,
        volume: 0,
        sparkline: [100],
        updatedAt: 0
    };
}

function overview(mostActive: StockSummary[]): MarketOverview {
    return { gainers: [], losers: [], mostActive, sectors: [], total: 0, asOf: '' };
}

describe('suggestedStocks', () => {
    it('offers nothing until the overview has loaded', () => {
        expect(suggestedStocks(undefined)).toEqual([]);
    });

    it('offers the most active stocks, in order, up to the cap', () => {
        const active = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(stock);
        const offered = suggestedStocks(overview(active));
        expect(offered.map((item) => item.symbol)).toEqual(['A', 'B', 'C', 'D', 'E']);
        expect(offered).toHaveLength(MAX_SUGGESTIONS);
    });
});

describe('starterStocks', () => {
    const active = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(stock);
    const symbols = (followed: string[]) =>
        starterStocks(overview(active), followed).map((item) => item.symbol);

    it('offers nothing until the overview has loaded', () => {
        expect(starterStocks(undefined, [])).toEqual([]);
    });

    it('offers five when nothing is followed yet', () => {
        expect(symbols([])).toEqual(['A', 'B', 'C', 'D', 'E']);
    });

    it('drops to three once something is followed, and never repeats it', () => {
        expect(symbols(['B'])).toEqual(['A', 'C', 'D']);
        expect(symbols(['A', 'B', 'C'])).toEqual(['D', 'E', 'F']);
    });

    it('ignores followed stocks that are not among the most active', () => {
        expect(symbols(['ZZZ'])).toEqual(['A', 'B', 'C']);
    });

    it('offers fewer, or none, when most of them are already followed', () => {
        expect(symbols(['A', 'B', 'C', 'D', 'E', 'F'])).toEqual(['G']);
        expect(symbols(['A', 'B', 'C', 'D', 'E', 'F', 'G'])).toEqual([]);
    });
});
