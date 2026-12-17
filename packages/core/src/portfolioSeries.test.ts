import { describe, expect, it } from 'vitest';
import type { History } from './contracts';
import { portfolioCost, portfolioSeries } from './portfolioSeries';

const holdings = [
    { symbol: 'AAPL', quantity: 2_000_000, averageCost: 9_000 },
    { symbol: 'MSFT', quantity: 500_000, averageCost: 20_000 }
];
const aapl: History = {
    symbol: 'AAPL',
    period: '1D',
    points: [
        { t: 100, p: 10_000 },
        { t: 200, p: 10_500 },
        { t: 300, p: 11_000 }
    ]
};
const msft: History = {
    symbol: 'MSFT',
    period: '1D',
    points: [
        { t: 100, p: 20_000 },
        { t: 250, p: 22_000 }
    ]
};

describe('portfolioSeries', () => {
    it('adds up what was paid for every holding', () => {
        expect(portfolioCost(holdings)).toBe(28_000);
    });

    it('values the holdings at each time, carrying the last known price forward', () => {
        const series = portfolioSeries(holdings, [aapl, msft], 33_000)!;
        expect(series.points).toEqual([
            { t: 100, p: 30_000 },
            { t: 200, p: 31_000 },
            { t: 300, p: 33_000 }
        ]);
    });

    it('ends on the live value and measures the change from the first point', () => {
        const series = portfolioSeries(holdings, [aapl, msft], 33_600)!;
        expect(series.points.at(-1)).toEqual({ t: 300, p: 33_600 });
        expect(series.base).toBe(30_000);
        expect(series.change).toMatchObject({ amount: 3_600, basisPoints: 1_200, direction: 'up' });
        expect(series.period).toBe('1D');
    });

    it('measures the day against the previous close so it matches the list', () => {
        const series = portfolioSeries(holdings, [aapl, msft], 33_600, 32_000)!;
        expect(series.base).toBe(32_000);
        expect(series.change).toMatchObject({ amount: 1_600, basisPoints: 500 });
    });

    it('waits until every holding has history for the same period', () => {
        expect(portfolioSeries(holdings, [aapl], 1)).toBeUndefined();
        expect(portfolioSeries(holdings, [aapl, { ...msft, period: '1W' }], 1)).toBeUndefined();
        expect(portfolioSeries(holdings, [aapl, { ...msft, points: [] }], 1)).toBeUndefined();
        expect(portfolioSeries([], [], 0)).toBeUndefined();
    });
});
