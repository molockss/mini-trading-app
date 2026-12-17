import type { StockSummary } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { requestableSymbols, stocksInOrder } from './symbols';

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

describe('requestableSymbols', () => {
    it('drops duplicates and anything the server would reject', () => {
        expect(requestableSymbols(['AAPL', 'aapl', 'AAPL', '', 'TOOLONG', 'MS FT', 'KO'])).toEqual([
            'AAPL',
            'KO'
        ]);
    });
});

describe('stocksInOrder', () => {
    it('keeps the stored order and skips symbols the server did not return', () => {
        const rows = stocksInOrder(
            ['MSFT', 'GONE', 'AAPL', 'MSFT'],
            [stock('AAPL'), stock('MSFT')]
        );
        expect(rows.map((row) => row.symbol)).toEqual(['MSFT', 'AAPL']);
    });

    it('shows a stock once even when the server repeats it', () => {
        const rows = stocksInOrder(['AAPL'], [stock('AAPL'), stock('AAPL')]);
        expect(rows).toHaveLength(1);
    });
});
