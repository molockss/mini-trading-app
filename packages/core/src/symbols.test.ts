import { describe, expect, it } from 'vitest';
import type { MarketOverview, StockSummary } from './contracts';
import {
    MAX_SUGGESTIONS,
    parseStoredSymbols,
    requestableSymbols,
    stocksInOrder,
    suggestedStocks
} from './symbols';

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

describe('parseStoredSymbols', () => {
    it('reads a stored list', () => {
        expect(parseStoredSymbols('["AAPL","MSFT"]')).toEqual(['AAPL', 'MSFT']);
    });

    it('falls back to empty for missing, corrupt or wrong-shaped data', () => {
        expect(parseStoredSymbols(null)).toEqual([]);
        expect(parseStoredSymbols('{oops')).toEqual([]);
        expect(parseStoredSymbols('{"AAPL":true}')).toEqual([]);
        expect(parseStoredSymbols('["AAPL",7,null]')).toEqual(['AAPL']);
    });

    it('drops anything that is not a valid ticker', () => {
        expect(parseStoredSymbols('["AAPL","aapl","TOOLONG","A B","",".."]')).toEqual(['AAPL']);
    });
});

describe('suggestedStocks', () => {
    const active = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(stock);
    const symbols = (followed: string[]) =>
        suggestedStocks(overview(active), followed).map((item) => item.symbol);

    it('offers nothing until the overview has loaded', () => {
        expect(suggestedStocks(undefined)).toEqual([]);
        expect(suggestedStocks(undefined, [])).toEqual([]);
    });

    it('offers the most active stocks, in order, up to the cap', () => {
        const offered = suggestedStocks(overview(active));
        expect(offered.map((item) => item.symbol)).toEqual(['A', 'B', 'C', 'D', 'E']);
        expect(offered).toHaveLength(MAX_SUGGESTIONS);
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
