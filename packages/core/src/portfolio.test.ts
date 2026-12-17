import { describe, expect, it } from 'vitest';
import {
    formatQuantity,
    holdingsValue,
    positionOf,
    positionValue,
    summarisePortfolio
} from './portfolio';

const stocks = [
    { symbol: 'AAPL', previousClose: 10_000 },
    { symbol: 'MSFT', previousClose: 20_000 }
];
const holdings = [
    { symbol: 'AAPL', quantity: 3_000_000, averageCost: 8_000 },
    { symbol: 'MSFT', quantity: 2_000_000, averageCost: 25_000 },
    { symbol: 'GONE', quantity: 9_000_000, averageCost: 1_000 }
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

describe('positionOf', () => {
    it('reports value, today and total return for one holding', () => {
        const position = positionOf(
            { symbol: 'AAPL', quantity: 3_000_000, averageCost: 8_000 },
            11_000,
            10_000
        );
        expect(position.value).toBe(33_000);
        expect(position.today).toMatchObject({ amount: 3_000, basisPoints: 1_000 });
        expect(position.total).toMatchObject({ amount: 9_000, basisPoints: 3_750 });
    });
});

describe('fractional quantities', () => {
    it('values a fractional position in whole cents, rounding half up', () => {
        expect(positionValue(2_500_000, 10_001)).toBe(25_003);
        expect(positionValue(34_100, 9_237)).toBe(315);
        expect(positionValue(500_000, 1)).toBe(1);
        expect(positionValue(499_999, 1)).toBe(0);
        expect(positionValue(30_000_000, 25_473)).toBe(764_190);
    });

    it('stays exact where a float multiplication would drift', () => {
        expect(positionValue(1_100_000, 3)).toBe(3);
        expect(positionValue(9_000_000_000_000, 99_999)).toBe(899_991_000_000);
    });

    it('formats a quantity without trailing zeros', () => {
        expect(formatQuantity(30_000_000)).toBe('30');
        expect(formatQuantity(2_500_000)).toBe('2.5');
        expect(formatQuantity(34_100)).toBe('0.0341');
        expect(formatQuantity(1_234_000_001)).toBe('1,234.000001');
    });

    it('reports a fractional position against its close and its cost', () => {
        const position = positionOf(
            { symbol: 'MSFT', quantity: 2_500_000, averageCost: 40_000 },
            46_820,
            46_000
        );
        expect(position.value).toBe(117_050);
        expect(position.today.amount).toBe(2_050);
        expect(position.total.amount).toBe(17_050);
    });
});
