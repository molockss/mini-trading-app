import { historySchema, stockDetailSchema, stockListSchema } from '@trading/core';
import { PERIODS } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { STOCKS } from '../stocks';
import { Market } from './market';
import { DAY_MS } from './series';

const START = Date.UTC(2026, 0, 15, 12);

function createMarket() {
    let now = START;
    const market = new Market({ stocks: STOCKS, now: () => now, seed: 'test' });
    return {
        market,
        advance: (ms: number) => {
            now += ms;
        },
        now: () => now
    };
}

describe('market simulation', () => {
    it('produces the same series for the same seed and clock', () => {
        const first = createMarket();
        const second = createMarket();
        for (let step = 0; step < 50; step += 1) {
            first.advance(400);
            second.advance(400);
            expect(first.market.step()).toEqual(second.market.step());
        }
        expect(first.market.history('AAPL', '1Y')).toEqual(second.market.history('AAPL', '1Y'));
    });

    it('matches the shared contract for every response shape', () => {
        const { market } = createMarket();
        expect(() => stockListSchema.parse(market.summaries())).not.toThrow();
        for (const stock of STOCKS) {
            expect(() => stockDetailSchema.parse(market.detail(stock.symbol))).not.toThrow();
            for (const period of PERIODS) {
                expect(() =>
                    historySchema.parse(market.history(stock.symbol, period))
                ).not.toThrow();
            }
        }
    });

    it('ends every history period on the current live price', () => {
        const { market, advance } = createMarket();
        for (let step = 0; step < 200; step += 1) {
            advance(400);
            market.step();
        }
        const current = market.quote('NVDA')!.price;
        for (const period of PERIODS) {
            expect(market.history('NVDA', period)!.points.at(-1)!.p).toBe(current);
        }
    });

    it('returns points in time order inside the requested window', () => {
        const { market, now } = createMarket();
        const windows = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 365, ALL: 5 * 365 };
        for (const period of PERIODS) {
            const { points } = market.history('TSLA', period)!;
            const times = points.map((point) => point.t);
            expect(times).toEqual([...times].sort((a, b) => a - b));
            expect(times[0]).toBeGreaterThanOrEqual(now() - windows[period] * DAY_MS);
            expect(points.length).toBeGreaterThan(100);
            expect(points.length).toBeLessThanOrEqual(300);
        }
    });

    it('keeps history strictly ordered after hours of live trading', () => {
        const { market, advance, now } = createMarket();
        for (let second = 0; second < 3 * 60 * 60; second += 20) {
            advance(20_000);
            market.step();
        }
        for (const period of PERIODS) {
            const { points } = market.history('TSLA', period)!;
            const times = points.map((point) => point.t);
            expect(times.every((time, index) => index === 0 || time > times[index - 1]!)).toBe(
                true
            );
            expect(times.at(-1)).toBe(now());
            expect(points.length).toBeLessThanOrEqual(300);
        }
    });

    it('keeps the 52-week range around the day range for every stock', () => {
        const { market } = createMarket();
        for (const stock of STOCKS) {
            const { stats } = market.detail(stock.symbol)!;
            expect(stats.yearHigh).toBeGreaterThanOrEqual(stats.dayHigh);
            expect(stats.yearLow).toBeLessThanOrEqual(stats.dayLow);
        }
    });

    it('keeps coarser periods consistent with finer ones', () => {
        const { market } = createMarket();
        const week = new Map(
            market.history('MSFT', '1W')!.points.map((point) => [point.t, point.p])
        );
        const shared = market.history('MSFT', '1D')!.points.filter((point) => week.has(point.t));
        expect(shared.length).toBeGreaterThan(10);
        for (const point of shared) expect(week.get(point.t)).toBe(point.p);
    });

    it('keeps prices positive and moves small over a long run', () => {
        const { market, advance } = createMarket();
        const start = market.quote('COIN')!.price;
        let largestMove = 0;
        let previous = start;
        for (let step = 0; step < 20_000; step += 1) {
            advance(400);
            for (const tick of market.step()) {
                expect(tick.price).toBeGreaterThan(0);
                if (tick.symbol !== 'COIN') continue;
                largestMove = Math.max(largestMove, Math.abs(tick.price - previous) / previous);
                previous = tick.price;
            }
        }
        expect(largestMove).toBeLessThan(0.01);
        expect(Math.abs(previous - start) / start).toBeLessThan(0.25);
    });

    it('returns nothing for a symbol it does not know', () => {
        const { market } = createMarket();
        expect(market.quote('NOPE')).toBeUndefined();
        expect(market.detail('NOPE')).toBeUndefined();
        expect(market.history('NOPE', '1D')).toBeUndefined();
    });
});
