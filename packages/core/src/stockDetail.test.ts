import { describe, expect, it } from 'vitest';
import type { History } from './contracts';
import { stockDetailView } from './stockDetail';

const stock = { symbol: 'AAPL', price: 10_500, previousClose: 10_000 };

function history(overrides: Partial<History> = {}): History {
    return {
        symbol: 'AAPL',
        period: '1M',
        points: [
            { t: 100, p: 8_000 },
            { t: 200, p: 9_000 },
            { t: 300, p: 10_400 }
        ],
        ...overrides
    };
}

describe('stock detail view', () => {
    it('measures from the previous close until a chart has loaded', () => {
        const view = stockDetailView({ stock, period: '1D' });

        expect(view).toEqual({
            price: 10_500,
            base: 10_000,
            change: { amount: 500, basisPoints: 500, direction: 'up' },
            points: [],
            shownPeriod: '1D',
            isSwitchingPeriod: false
        });
    });

    it('prefers the live price over the snapshot', () => {
        const view = stockDetailView({ stock, live: { price: 9_900, ts: 1 }, period: '1D' });

        expect(view.price).toBe(9_900);
        expect(view.change).toEqual({ amount: -100, basisPoints: -100, direction: 'down' });
    });

    it('keeps the one-day change against the previous close so the page agrees with the list', () => {
        const view = stockDetailView({ stock, period: '1D', history: history({ period: '1D' }) });

        expect(view.base).toBe(10_000);
        expect(view.change.basisPoints).toBe(500);
    });

    it('measures from the first point of the period on screen', () => {
        const view = stockDetailView({ stock, period: '1M', history: history() });

        expect(view.base).toBe(8_000);
        expect(view.change).toEqual({ amount: 2_500, basisPoints: 3_125, direction: 'up' });
        expect(view.shownPeriod).toBe('1M');
        expect(view.isSwitchingPeriod).toBe(false);
    });

    it('keeps describing the old period while the next one loads', () => {
        const view = stockDetailView({ stock, period: '1Y', history: history() });

        expect(view.shownPeriod).toBe('1M');
        expect(view.base).toBe(8_000);
        expect(view.isSwitchingPeriod).toBe(true);
    });

    it('says the first chart is still loading when a longer period was asked for', () => {
        const view = stockDetailView({ stock, period: '1Y' });

        expect(view.shownPeriod).toBe('1D');
        expect(view.isSwitchingPeriod).toBe(true);
    });

    it('ends the chart on a live price that is at least as new as the last point', () => {
        const data = history();
        const view = stockDetailView({
            stock,
            live: { price: 10_800, ts: 300 },
            period: '1M',
            history: data
        });

        expect(view.points).toEqual([
            { t: 100, p: 8_000 },
            { t: 200, p: 9_000 },
            { t: 300, p: 10_800 }
        ]);
        expect(data.points.at(-1)).toEqual({ t: 300, p: 10_400 });
    });

    it('leaves the chart alone when the live price is older than its last point', () => {
        const data = history();
        const view = stockDetailView({
            stock,
            live: { price: 10_100, ts: 250 },
            period: '1M',
            history: data
        });

        expect(view.points).toBe(data.points);
        expect(view.price).toBe(10_100);
    });

    it('leaves the chart alone without a live price', () => {
        const data = history();
        expect(stockDetailView({ stock, period: '1M', history: data }).points).toBe(data.points);
    });

    it('patches a chart of one point', () => {
        const view = stockDetailView({
            stock,
            live: { price: 10_800, ts: 500 },
            period: '1M',
            history: history({ points: [{ t: 300, p: 10_400 }] })
        });

        expect(view.points).toEqual([{ t: 300, p: 10_800 }]);
        expect(view.base).toBe(10_400);
    });

    it('ignores a chart left over from another stock', () => {
        const view = stockDetailView({
            stock,
            period: '1M',
            history: history({ symbol: 'MSFT' })
        });

        expect(view.base).toBe(10_000);
        expect(view.points).toEqual([]);
        expect(view.shownPeriod).toBe('1D');
    });

    it('treats an empty chart as no chart', () => {
        const view = stockDetailView({ stock, period: '1M', history: history({ points: [] }) });

        expect(view.base).toBe(10_000);
        expect(view.shownPeriod).toBe('1D');
        expect(view.isSwitchingPeriod).toBe(true);
    });

    it('reports no change against a base equal to the price', () => {
        const view = stockDetailView({ stock: { ...stock, price: 10_000 }, period: '1D' });
        expect(view.change).toEqual({ amount: 0, basisPoints: 0, direction: 'flat' });
    });
});
