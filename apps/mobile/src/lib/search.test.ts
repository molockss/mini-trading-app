import type { StockSummary } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { MAX_SEARCH_RESULTS, hasMoreResults, topResults } from './search';

function stocks(count: number): StockSummary[] {
    return Array.from({ length: count }, (_, index) => ({
        symbol: `S${index}`,
        name: `Stock ${index}`,
        exchange: 'NASDAQ',
        sector: 'technology',
        currency: 'USD',
        price: 100,
        previousClose: 100,
        marketCap: 100,
        volume: 0,
        sparkline: [100],
        updatedAt: 0
    }));
}

describe('topResults', () => {
    it('keeps the server order and stops at the cap', () => {
        const shown = topResults(stocks(50));
        expect(shown).toHaveLength(MAX_SEARCH_RESULTS);
        expect(shown[0]?.symbol).toBe('S0');
        expect(shown.at(-1)?.symbol).toBe('S19');
    });

    it('shows a short result whole', () => {
        expect(topResults(stocks(3))).toHaveLength(3);
    });
});

describe('hasMoreResults', () => {
    it('offers the full list only when matches were left out', () => {
        expect(hasMoreResults(MAX_SEARCH_RESULTS)).toBe(false);
        expect(hasMoreResults(MAX_SEARCH_RESULTS + 1)).toBe(true);
    });
});
