import { describe, expect, it } from 'vitest';
import { holdingsValue, summarisePortfolio } from './portfolio';

const stocks = [
    { symbol: 'AAPL', previousClose: 10_000 },
    { symbol: 'MSFT', previousClose: 20_000 }
];
const holdings = [
    { symbol: 'AAPL', shares: 3, averageCost: 8_000 },
    { symbol: 'MSFT', shares: 2, averageCost: 25_000 },
    { symbol: 'GONE', shares: 9, averageCost: 1_000 }
];
const prices: Record<string, number> = { AAPL: 11_000, MSFT: 19_000 };

describe('portfolio', () => {
    it('values holdings in whole cents and skips symbols with no price', () => {
        expect(holdingsValue(holdings, (symbol) => prices[symbol])).toBe(71_000);
    });

    it('measures today against the previous close and all time against cost', () => {
        const summary = summarisePortfolio(holdings, stocks, 71_000);
        expect(summary.today).toMatchObject({ amount: 1_000, direction: 'up' });
        expect(summary.allTime).toMatchObject({ amount: -3_000, direction: 'down' });
    });

    it('leaves a delisted holding out of the cost as well as the value', () => {
        const summary = summarisePortfolio([holdings[2]!], stocks, 0);
        expect(summary.allTime.direction).toBe('flat');
    });
});
