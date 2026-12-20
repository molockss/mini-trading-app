import type { StockSort, StockSummary } from '@trading/core';
import {
    SECTORS,
    historySchema,
    marketOverviewSchema,
    marketStatusSchema,
    portfolioSchema,
    stockDetailSchema,
    stockPageSchema
} from '@trading/core';
import { PERIODS, priceChange } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { STOCKS } from '../stocks';
import { createStocks } from '../syntheticStocks';
import type { MarketOptions } from './market';
import { Market } from './market';
import { DAY_MS } from './series';

const HOUR_MS = 60 * 60 * 1000;
const THURSDAY_MIDDAY_SESSION = Date.UTC(2026, 0, 15, 15);
const THURSDAY_CLOSE = Date.UTC(2026, 0, 15, 21);

function createMarket(options: Partial<MarketOptions> = {}, start = THURSDAY_MIDDAY_SESSION) {
    let now = start;
    const market = new Market({ stocks: STOCKS, now: () => now, seed: 'test', ...options });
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
        expect(() => stockPageSchema.parse(market.page({ limit: 100 }))).not.toThrow();
        expect(() => marketOverviewSchema.parse(market.overview())).not.toThrow();
        expect(() => marketStatusSchema.parse(market.session())).not.toThrow();
        expect(() => portfolioSchema.parse(market.portfolio())).not.toThrow();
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

    const windows = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 365, '5Y': 5 * 365 };

    it('returns points in time order inside the requested window', () => {
        const { market, now } = createMarket({ alwaysOpen: true });
        for (const period of PERIODS) {
            const { points } = market.history('TSLA', period)!;
            const times = points.map((point) => point.t);
            expect(times).toEqual([...times].sort((a, b) => a - b));
            expect(times[0]).toBeGreaterThanOrEqual(now() - windows[period] * DAY_MS);
            expect(points.length).toBeGreaterThan(100);
            expect(points.length).toBeLessThanOrEqual(300);
        }
    });

    const inSession = (time: number) => {
        const date = new Date(time);
        const minutes = date.getUTCHours() * 60 + date.getUTCMinutes();
        const weekday = date.getUTCDay() >= 1 && date.getUTCDay() <= 5;
        return weekday && minutes >= 14 * 60 + 30 && time % DAY_MS <= 21 * HOUR_MS;
    };
    const FRIDAY_OPEN = Date.UTC(2026, 0, 16, 14, 30);
    const FRIDAY_CLOSE = Date.UTC(2026, 0, 16, 21);

    it.each([
        ['mid-session', THURSDAY_MIDDAY_SESSION, Date.UTC(2026, 0, 15, 14, 30), 5],
        ['after the close', Date.UTC(2026, 0, 16, 23), FRIDAY_OPEN, 60],
        ['on a weekend', Date.UTC(2026, 0, 17, 10), FRIDAY_OPEN, 60],
        ['before Monday opens', Date.UTC(2026, 0, 19, 9), FRIDAY_OPEN, 60]
    ])(
        'draws 1D from the session open and never through closed hours, %s',
        (_when, at, open, least) => {
            const { market } = createMarket({}, at);
            const { points } = market.history('TSLA', '1D')!;
            const times = points.map((point) => point.t);

            expect(times.every(inSession)).toBe(true);
            expect(times[0]).toBeGreaterThanOrEqual(open);
            expect(times[0]! - open).toBeLessThan(6 * 60_000);
            expect(times).toEqual([...new Set(times)].sort((a, b) => a - b));
            expect(points.length).toBeGreaterThanOrEqual(least);
            expect(points.length).toBeLessThanOrEqual(80);
        }
    );

    it('ends a closed 1D chart at the close, on the price and change the rows show', () => {
        const { market } = createMarket({}, Date.UTC(2026, 0, 17, 10));
        for (const seed of STOCKS) {
            const row = market.bySymbols([seed.symbol])[0]!;
            const day = market.history(seed.symbol, '1D')!.points;
            const week = market.history(seed.symbol, '1W')!.points;
            const thursday = week.filter((point) => point.t <= THURSDAY_CLOSE).at(-1)!;

            expect(day.at(-1)).toEqual({ t: FRIDAY_CLOSE, p: row.price });
            expect(row.sparkline.at(-1)).toBe(row.price);
            expect(THURSDAY_CLOSE - thursday.t).toBeLessThan(45 * 60_000);
            expect(Math.abs(thursday.p - row.previousClose)).toBeLessThan(row.price / 50);
        }
    });

    it('keeps every period out of closed hours and weekends', () => {
        for (const at of [THURSDAY_MIDDAY_SESSION, Date.UTC(2026, 0, 17, 10)]) {
            const { market } = createMarket({}, at);
            for (const period of PERIODS) {
                const { points } = market.history('TSLA', period)!;
                expect(points.map((point) => point.t).filter((time) => !inSession(time))).toEqual(
                    []
                );
                expect(points.length).toBeGreaterThanOrEqual(period === '1D' ? 5 : 35);
                expect(points.length).toBeLessThanOrEqual(300);
            }
        }
    });

    it('draws a live session from its open, starting at the previous close', () => {
        const run = createMarket({}, Date.UTC(2026, 0, 17, 10));
        const close = run.market.bySymbols(['AAPL'])[0]!.price;
        const mondayOpen = Date.UTC(2026, 0, 19, 14, 30);
        run.advance(mondayOpen - run.now());
        run.market.step();

        expect(run.market.history('AAPL', '1D')!.points).toEqual([
            { t: mondayOpen, p: run.market.quote('AAPL')!.price }
        ]);

        trade(run, 2 * HOUR_MS);
        const { points } = run.market.history('AAPL', '1D')!;
        expect(points[0]!.t - mondayOpen).toBeLessThan(10 * 60_000);
        expect(Math.abs(points[0]!.p - close)).toBeLessThan(close / 100);
        expect(points.every((point) => point.t >= mondayOpen)).toBe(true);
        expect(points.at(-1)).toEqual({ t: run.now(), p: run.market.quote('AAPL')!.price });
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(close);
    });

    it('keeps a rolling day that passes through the previous close when it is always open', () => {
        const { market, now } = createMarket({ alwaysOpen: true });
        const { points } = market.history('AAPL', '1D')!;
        const wednesdayClose = THURSDAY_CLOSE - DAY_MS;
        const atClose = points.reduce((nearest, point) =>
            Math.abs(point.t - wednesdayClose) < Math.abs(nearest.t - wednesdayClose)
                ? point
                : nearest
        );

        expect(points[0]!.t).toBeGreaterThanOrEqual(now() - DAY_MS);
        expect(points.length).toBeGreaterThan(200);
        expect(atClose.p).toBe(market.bySymbols(['AAPL'])[0]!.previousClose);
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

    it('keeps low, day low, price, day high and high in order, a believable distance apart', () => {
        const stocks = createStocks(5_000, 'test');
        const sample = [...STOCKS, ...stocks.filter((_stock, index) => index % 25 === 0)];
        const market = new Market({ stocks, now: () => THURSDAY_MIDDAY_SESSION, seed: 'test' });
        for (let step = 0; step < 200; step += 1) market.step();

        for (const stock of sample) {
            const { price, stats } = market.detail(stock.symbol)!;
            const year = market.history(stock.symbol, '1Y')!.points.map((point) => point.p);

            expect(stats.yearLow).toBeLessThanOrEqual(stats.dayLow);
            expect(stats.dayLow).toBeLessThanOrEqual(price);
            expect(price).toBeLessThanOrEqual(stats.dayHigh);
            expect(stats.dayHigh).toBeLessThanOrEqual(stats.yearHigh);
            expect(stats.yearLow).toBe(Math.min(stats.dayLow, ...year));
            expect(stats.yearHigh).toBe(Math.max(stats.dayHigh, ...year));
            expect(stats.yearHigh).toBeLessThan(3 * stats.yearLow);
            expect(stats.yearHigh).toBeGreaterThan(1.05 * stats.yearLow);
        }
    });

    it('does not pin the 52-week low to the day low across the curated list', () => {
        const { market } = createMarket();
        const pinned = STOCKS.filter((stock) => {
            const { stats } = market.detail(stock.symbol)!;
            return stats.yearLow === stats.dayLow;
        });

        expect(pinned.length).toBeLessThan(STOCKS.length / 4);
    });

    it('keeps coarser periods consistent with finer ones', () => {
        const { market } = createMarket({}, Date.UTC(2026, 0, 17, 10));
        const week = new Map(
            market.history('MSFT', '1W')!.points.map((point) => [point.t, point.p])
        );
        const shared = market.history('MSFT', '1D')!.points.filter((point) => week.has(point.t));
        expect(shared.length).toBeGreaterThan(5);
        for (const point of shared) expect(week.get(point.t)).toBe(point.p);
    });

    it('keeps prices positive and moves small over a long run', () => {
        const { market, advance } = createMarket();
        const start = market.quote('COIN')!.price;
        let largestMove = 0;
        let previous = start;
        for (let step = 0; step < 20_000; step += 1) {
            advance(400);
            if (!market.step().includes('COIN')) continue;
            const { price } = market.quote('COIN')!;
            expect(price).toBeGreaterThan(0);
            largestMove = Math.max(largestMove, Math.abs(price - previous) / previous);
            previous = price;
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

    function trade(run: ReturnType<typeof createMarket>, ms: number, stepMs = 60_000) {
        const moved = new Set<string>();
        for (let elapsed = 0; elapsed < ms; elapsed += stepMs) {
            run.advance(stepMs);
            run.market.step().forEach((symbol) => moved.add(symbol));
        }
        return moved;
    }

    it('holds the previous close still while the session trades', () => {
        const run = createMarket();
        const before = run.market.bySymbols(['AAPL'])[0]!.previousClose;

        expect(trade(run, 5 * HOUR_MS).has('AAPL')).toBe(true);

        expect(run.now()).toBeLessThan(THURSDAY_CLOSE);
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(before);
    });

    it('reads the previous close off the generated series at the last official close', () => {
        const { market } = createMarket({ alwaysOpen: true });
        const wednesdayClose = THURSDAY_CLOSE - DAY_MS;
        const { points } = market.history('AAPL', '1D')!;
        const atClose = points.reduce((nearest, point) =>
            Math.abs(point.t - wednesdayClose) < Math.abs(nearest.t - wednesdayClose)
                ? point
                : nearest
        );

        expect(Math.abs(atClose.t - wednesdayClose)).toBeLessThan(DAY_MS / 256);
        expect(market.bySymbols(['AAPL'])[0]!.previousClose).toBe(atClose.p);
    });

    const everyStock = (market: Market) => market.bySymbols(STOCKS.map((seed) => seed.symbol));
    const changes = (market: Market) =>
        everyStock(market).map((stock) => priceChange(stock.price, stock.previousClose).amount);

    it('keeps the session change while closed, then measures from that close at the next open', () => {
        const run = createMarket();
        const wednesdayClose = run.market.bySymbols(['AAPL'])[0]!.previousClose;
        trade(run, 6 * HOUR_MS);
        expect(run.now()).toBe(THURSDAY_CLOSE);
        const atClose = run.market.quote('AAPL')!.price;
        const sessionChanges = changes(run.market);

        expect(trade(run, 17 * HOUR_MS).size).toBe(0);

        const closed = run.market.bySymbols(['AAPL'])[0]!;
        expect(run.market.session()).toMatchObject({ status: 'closed', sessionDate: '2026-01-15' });
        expect(closed.price).toBe(atClose);
        expect(closed.previousClose).toBe(wednesdayClose);
        expect(changes(run.market)).toEqual(sessionChanges);
        expect(sessionChanges.filter((amount) => amount !== 0).length).toBeGreaterThan(10);
        expect(run.market.history('AAPL', '1D')!.points.at(-1)!.p).toBe(atClose);

        trade(run, 30 * 60_000, 30 * 60_000);
        expect(run.market.session()).toMatchObject({ status: 'open', sessionDate: '2026-01-16' });
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(atClose);

        expect(trade(run, HOUR_MS).size).toBeGreaterThan(0);
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(atClose);
    });

    it('lists gainers and losers in the same order all through the closed period', () => {
        const run = createMarket();
        trade(run, 6 * HOUR_MS);
        const ranked = () => ({
            overview: run.market.overview(),
            gain: run.market.page({ sort: 'gain', limit: 20 })!.items.map(basisPoints),
            drop: run.market.page({ sort: 'drop', limit: 20 })!.items.map(basisPoints)
        });
        const atClose = ranked();

        trade(run, 17 * HOUR_MS);
        const beforeOpen = ranked();

        expect(atClose.overview.gainers.length).toBeGreaterThan(0);
        expect(atClose.overview.losers.length).toBeGreaterThan(0);
        expect(beforeOpen.overview.gainers.map(basisPoints)).toEqual(
            atClose.overview.gainers.map(basisPoints)
        );
        expect(beforeOpen.gain).toEqual(atClose.gain);
        expect(beforeOpen.drop).toEqual(atClose.drop);
        expect(beforeOpen.gain).toEqual([...beforeOpen.gain].sort((a, b) => b - a));
        expect(beforeOpen.gain[0]).toBe(basisPoints(beforeOpen.overview.gainers[0]!));
        expect(beforeOpen.drop[0]).toBe(basisPoints(beforeOpen.overview.losers[0]!));
    });

    it('keeps ticking through the close when it is always open, and says so', () => {
        const run = createMarket({ alwaysOpen: true });
        trade(run, 6 * HOUR_MS);
        const atClose = run.market.quote('AAPL')!.price;

        expect(trade(run, 2 * HOUR_MS).has('AAPL')).toBe(true);

        expect(run.market.session()).toMatchObject({ status: 'open', simulated: true });
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(atClose);
    });

    it('shows the last session change when it starts while the market is closed', () => {
        const saturday = Date.UTC(2026, 0, 17, 10);
        const run = createMarket({}, saturday);
        const thursdayClose = THURSDAY_CLOSE;
        const { points } = run.market.history('AAPL', '1W')!;
        const nearThursdayClose = points.reduce((nearest, point) =>
            Math.abs(point.t - thursdayClose) < Math.abs(nearest.t - thursdayClose)
                ? point
                : nearest
        );
        const started = changes(run.market);
        const frozen = run.market.bySymbols(['AAPL'])[0]!;

        expect(started.filter((amount) => amount !== 0).length).toBeGreaterThan(15);
        expect(Math.abs(frozen.previousClose - nearThursdayClose.p)).toBeLessThan(
            frozen.price / 100
        );
        expect(Math.abs(priceChange(frozen.price, frozen.previousClose).basisPoints)).toBeLessThan(
            1_500
        );
        expect(run.market.overview().gainers.length).toBeGreaterThan(0);
        expect(run.market.overview().losers.length).toBeGreaterThan(0);

        expect(trade(run, 52 * HOUR_MS).size).toBe(0);
        expect(changes(run.market)).toEqual(started);

        expect(trade(run, 3 * HOUR_MS).has('AAPL')).toBe(true);
        expect(run.market.session().status).toBe('open');
        expect(run.market.bySymbols(['AAPL'])[0]!.previousClose).toBe(frozen.price);
    });

    it('starts the same closed market with the same changes every time', () => {
        const saturday = Date.UTC(2026, 0, 17, 10);

        expect(changes(createMarket({}, saturday).market)).toEqual(
            changes(createMarket({}, saturday).market)
        );
    });

    it('still reads the close off the generated series when it starts always open', () => {
        const { market } = createMarket({ alwaysOpen: true }, Date.UTC(2026, 0, 17, 10));
        const stocks = market.bySymbols(STOCKS.map((seed) => seed.symbol));

        expect(stocks.some((stock) => stock.previousClose !== stock.price)).toBe(true);
    });

    it('reports the session around the clock it is given', () => {
        const open = createMarket().market.session();
        expect(open).toEqual({
            status: 'open',
            opensAt: '2026-01-15T14:30:00.000Z',
            closesAt: '2026-01-15T21:00:00.000Z',
            sessionDate: '2026-01-15',
            simulated: false
        });

        const saturday = createMarket({}, Date.UTC(2026, 0, 17, 10)).market.session();
        expect(saturday).toMatchObject({
            status: 'closed',
            opensAt: '2026-01-19T14:30:00.000Z',
            sessionDate: '2026-01-16'
        });

        const simulated = createMarket({ alwaysOpen: true }, Date.UTC(2026, 0, 17, 10));
        expect(simulated.market.session()).toMatchObject({
            status: 'open',
            sessionDate: '2026-01-19',
            simulated: true
        });
    });
});

describe('live sample retention', () => {
    const THREE_DAYS = 3 * DAY_MS;
    const SAMPLE_MS = 5 * 60_000;

    function run(size: number, chartFirst: string[] = []) {
        let now = THURSDAY_MIDDAY_SESSION;
        const market = new Market({
            stocks: createStocks(size, 'test'),
            now: () => now,
            seed: 'test',
            alwaysOpen: true
        });
        chartFirst.forEach((symbol) => market.history(symbol, '1D'));
        for (let elapsed = 0; elapsed < THREE_DAYS; elapsed += SAMPLE_MS) {
            now += SAMPLE_MS;
            market.step();
        }
        const olderLive = (symbol: string) =>
            market
                .history(symbol, '1W')!
                .points.filter(
                    (point) => point.t > THURSDAY_MIDDAY_SESSION && point.t < now - DAY_MS
                );
        return { market, olderLive };
    }

    it('keeps the full live history for every stock of a small market', () => {
        const { olderLive } = run(STOCKS.length);

        expect(olderLive('MSFT').length).toBeGreaterThan(0);
    });

    it('keeps only the last day in a large market until a chart is asked for', () => {
        const { olderLive } = run(150, ['AAPL']);

        expect(olderLive('AAPL').length).toBeGreaterThan(0);
        expect(olderLive('MSFT')).toEqual([]);
    });

    it('caches a bounded number of generated days however much history is asked for', () => {
        const market = new Market({
            stocks: STOCKS,
            now: () => THURSDAY_MIDDAY_SESSION,
            seed: 'test'
        });
        const before = market.history('AAPL', '3M');

        for (const stock of STOCKS) {
            for (const period of PERIODS) market.history(stock.symbol, period);
        }

        expect(market.stats().cachedDays).toBeLessThanOrEqual(STOCKS.length * 8);
        expect(market.history('AAPL', '3M')).toEqual(before);
    });

    it('answers the list and the 1D chart the same with or without the older samples', () => {
        const trimmed = run(150).market;
        const full = run(150, ['MSFT']).market;

        expect(trimmed.bySymbols(['MSFT'])).toEqual(full.bySymbols(['MSFT']));
        expect(trimmed.history('MSFT', '1D')).toEqual(full.history('MSFT', '1D'));
    });
});

describe('a market of thousands', () => {
    const stocks = createStocks(5_000, 'test');
    const market = new Market({
        stocks,
        now: () => THURSDAY_MIDDAY_SESSION,
        seed: 'test'
    });

    it('generates unique, contract-valid symbols after the curated list', () => {
        expect(stocks).toHaveLength(5_000);
        expect(stocks.slice(0, STOCKS.length)).toEqual(STOCKS);
        expect(new Set(stocks.map((stock) => stock.symbol)).size).toBe(5_000);
        expect(new Set(stocks.map((stock) => stock.name)).size).toBe(5_000);
        expect(createStocks(5_000, 'test')).toEqual(stocks);
        expect(() => stockDetailSchema.parse(market.detail(stocks.at(-1)!.symbol))).not.toThrow();
    });

    it('returns the curated list unchanged for a small or missing size', () => {
        expect(createStocks(20)).toEqual(STOCKS);
        expect(createStocks(3)).toEqual(STOCKS);
        expect(createStocks(Number.NaN)).toEqual(STOCKS);
    });

    it('pages through every stock exactly once in a stable order', () => {
        const seen: string[] = [];
        let cursor: string | undefined;
        do {
            const page = market.page({ limit: 100, cursor })!;
            expect(page.total).toBe(5_000);
            seen.push(...page.items.map((item) => item.symbol));
            cursor = page.nextCursor ?? undefined;
        } while (cursor);

        expect(seen).toEqual(stocks.map((stock) => stock.symbol));
    });

    it('searches name and ticker, ignoring case and surrounding spaces', () => {
        const byName = market.page({ q: '  cedar ROBOTICS ', limit: 50 })!;
        expect(byName.total).toBeGreaterThan(0);
        expect(byName.items.every((item) => /cedar robotics/i.test(item.name))).toBe(true);

        const byTicker = market.page({ q: 'aapl', limit: 50 })!;
        expect(byTicker.items[0]!.symbol).toBe('AAPL');

        expect(market.page({ q: 'no such company', limit: 50 })).toEqual({
            items: [],
            nextCursor: null,
            total: 0
        });
    });

    it('pages inside a search and rejects a cursor it did not issue', () => {
        const first = market.page({ q: 'robotics', limit: 10 })!;
        const second = market.page({ q: 'robotics', limit: 10, cursor: first.nextCursor! })!;
        const overlap = second.items.filter((item) => first.items.includes(item));

        expect(first.total).toBeGreaterThan(20);
        expect(second.items).toHaveLength(10);
        expect(overlap).toEqual([]);
        expect(market.page({ limit: 10, cursor: 'NOPE' })).toBeUndefined();
    });

    it('fetches specific symbols in the order asked and skips unknown ones', () => {
        const found = market.bySymbols(['KO', 'NOPE', 'AAPL']);
        expect(found.map((stock) => stock.symbol)).toEqual(['KO', 'AAPL']);
    });

    it('steps the whole market quickly', () => {
        const started = performance.now();
        for (let step = 0; step < 100; step += 1) market.step();
        expect(performance.now() - started).toBeLessThan(1_000);
    });
});

const basisPoints = (stock: StockSummary) =>
    priceChange(stock.price, stock.previousClose).basisPoints;

function everyPage(market: Market, filter: Parameters<Market['page']>[0], between = () => {}) {
    const items: StockSummary[] = [];
    let total = 0;
    let cursor: string | undefined;
    do {
        const page = market.page({ ...filter, cursor })!;
        items.push(...page.items);
        total = page.total;
        cursor = page.nextCursor ?? undefined;
        between();
    } while (cursor);
    return { items, total };
}

describe('sectors', () => {
    const stocks = createStocks(5_000, 'test');

    it('gives every curated stock its real sector', () => {
        const sectorOf = Object.fromEntries(STOCKS.map((stock) => [stock.symbol, stock.sector]));

        expect(sectorOf).toMatchObject({
            AAPL: 'technology',
            GOOGL: 'communication',
            AMZN: 'consumerDiscretionary',
            KO: 'consumerStaples',
            JPM: 'financials',
            UBER: 'industrials'
        });
    });

    it('spreads a large market over all eleven sectors, the same way every time', () => {
        const counts = new Map<string, number>();
        for (const stock of stocks) counts.set(stock.sector, (counts.get(stock.sector) ?? 0) + 1);

        expect([...counts.keys()].sort()).toEqual([...SECTORS].sort());
        expect(Math.min(...counts.values())).toBeGreaterThanOrEqual(100);
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(1_000);
        expect(createStocks(5_000, 'test').map((stock) => stock.sector)).toEqual(
            stocks.map((stock) => stock.sector)
        );
    });

    it('files a synthetic stock under the sector its name suggests', () => {
        const sectorOf = (word: string) =>
            new Set(stocks.filter((stock) => stock.name.includes(word)).map((s) => s.sector));

        expect([...sectorOf(' Robotics ')]).toEqual(['industrials']);
        expect([...sectorOf(' Pharma ')]).toEqual(['healthcare']);
        expect([...sectorOf(' Property ')]).toEqual(['realEstate']);
    });
});

describe('sorting and filtering the list', () => {
    const stocks = createStocks(5_000, 'test');
    const market = new Market({ stocks, now: () => THURSDAY_MIDDAY_SESSION, seed: 'test' });

    const KEYS: Record<StockSort, (stock: StockSummary) => number | string> = {
        marketCap: (stock) => -stock.marketCap,
        gain: (stock) => -basisPoints(stock),
        drop: basisPoints,
        active: (stock) => -stock.volume,
        name: (stock) => stock.name.toLowerCase()
    };

    it.each(Object.keys(KEYS) as StockSort[])(
        'pages through every stock once in %s order',
        (sort) => {
            const { items, total } = everyPage(market, { sort, limit: 100 });
            const keys = items.map(KEYS[sort]);

            expect(total).toBe(5_000);
            expect(new Set(items.map((item) => item.symbol)).size).toBe(5_000);
            expect(keys.every((key, index) => index === 0 || keys[index - 1]! <= key)).toBe(true);
        }
    );

    it('keeps the listing order when no sort is given', () => {
        const page = market.page({ limit: 30 })!;
        expect(page.items.map((item) => item.symbol)).toEqual(
            stocks.slice(0, 30).map((stock) => stock.symbol)
        );
    });

    it('filters by sector and counts only that sector', () => {
        const expected = stocks.filter((stock) => stock.sector === 'energy').length;
        const { items, total } = everyPage(market, {
            sector: 'energy',
            sort: 'marketCap',
            limit: 100
        });

        expect(total).toBe(expected);
        expect(items).toHaveLength(expected);
        expect(items.every((item) => item.sector === 'energy')).toBe(true);
        expect(items[0]!.marketCap).toBeGreaterThanOrEqual(items.at(-1)!.marketCap);
    });

    it('puts the largest companies first by market cap', () => {
        const top = market.page({ sort: 'marketCap', limit: 3 })!.items;
        expect(top.map((item) => item.symbol)).toEqual(['NVDA', 'GOOGL', 'AAPL']);
    });

    it('shows the same market cap and volume in a row and on the detail page', () => {
        const [row] = market.bySymbols(['AAPL']);
        const { stats } = market.detail('AAPL')!;

        expect(row).toMatchObject({ marketCap: stats.marketCap, volume: stats.volume });
        expect(row!.sector).toBe('technology');
    });
});

describe('cursors while prices move', () => {
    function liveMarket(size: number) {
        let now = THURSDAY_MIDDAY_SESSION;
        const market = new Market({
            stocks: createStocks(size, 'test'),
            now: () => now,
            seed: 'test',
            alwaysOpen: true
        });
        const trade = () => {
            for (let step = 0; step < 300; step += 1) {
                now += 1_000;
                market.step();
            }
        };
        return { market, trade };
    }

    it.each(['gain', 'drop', 'marketCap'] as const)(
        'never repeats or skips a row in one %s scroll',
        (sort) => {
            const { market, trade } = liveMarket(700);
            const before = market.page({ sort, limit: 100 })!.items.map((item) => item.symbol);

            const { items } = everyPage(market, { sort, limit: 50 }, trade);
            const after = market.page({ sort, limit: 100 })!.items.map((item) => item.symbol);

            expect(items).toHaveLength(700);
            expect(new Set(items.map((item) => item.symbol)).size).toBe(700);
            expect(items.slice(0, 100).map((item) => item.symbol)).toEqual(before);
            expect(after).not.toEqual(before);
        }
    );

    it('serves later pages in the frozen order but with the current price', () => {
        const { market, trade } = liveMarket(700);
        const first = market.page({ sort: 'gain', limit: 50 })!;
        trade();
        const second = market.page({ sort: 'gain', limit: 50, cursor: first.nextCursor! })!;

        for (const item of second.items) {
            expect(item.price).toBe(market.quote(item.symbol)!.price);
        }
    });

    it('lets two scrolls run side by side without sharing a position', () => {
        const { market } = liveMarket(150);
        const gain = market.page({ sort: 'gain', limit: 10 })!;
        const name = market.page({ sort: 'name', limit: 10 })!;

        const nextName = market.page({ limit: 10, cursor: name.nextCursor! })!;
        const names = [...name.items, ...nextName.items].map((item) => item.name.toLowerCase());

        expect(gain.nextCursor).not.toBe(name.nextCursor);
        expect(names).toEqual([...names].sort());
    });

    it('accepts a different page size mid-scroll', () => {
        const { market } = liveMarket(150);
        const first = market.page({ sort: 'name', limit: 10 })!;
        const rest = market.page({ limit: 90, cursor: first.nextCursor! })!;
        const whole = market.page({ sort: 'name', limit: 100 })!;

        expect([...first.items, ...rest.items].map((item) => item.symbol)).toEqual(
            whole.items.map((item) => item.symbol)
        );
    });

    it.each(['NOPE', 'NOPE:10', ':10'])('rejects the cursor %s', (cursor) => {
        expect(liveMarket(150).market.page({ limit: 10, cursor })).toBeUndefined();
    });

    it('rejects a real cursor with a position that is not a whole number', () => {
        const { market } = liveMarket(150);
        const [id] = market.page({ limit: 10 })!.nextCursor!.split(':');

        expect(market.page({ limit: 10, cursor: `${id}:-10` })).toBeUndefined();
        expect(market.page({ limit: 10, cursor: `${id}:1.5` })).toBeUndefined();
        expect(market.page({ limit: 10, cursor: `${id}:abc` })).toBeUndefined();
    });

    it('forgets the oldest scroll once many newer ones have started', () => {
        const { market } = liveMarket(150);
        const oldest = market.page({ limit: 10 })!.nextCursor!;
        const kept = market.page({ limit: 10 })!.nextCursor!;

        for (let scroll = 0; scroll < 499; scroll += 1) {
            market.page({ limit: 10 });
            market.page({ limit: 10, cursor: kept });
        }

        expect(market.page({ limit: 10, cursor: oldest })).toBeUndefined();
        expect(market.page({ limit: 10, cursor: kept })).toBeDefined();
    });

    it('keeps a scroll alive through any number of typeahead searches', () => {
        const { market } = liveMarket(700);
        const scroll = market.page({ limit: 10 })!.nextCursor!;

        for (let keystroke = 0; keystroke < 600; keystroke += 1) {
            const results = market.page({ q: 'a', limit: 10, paged: false })!;
            expect(results.items).toHaveLength(10);
            expect(results.total).toBeGreaterThan(10);
            expect(results.nextCursor).toBeNull();
        }

        expect(market.stats().savedOrders).toBe(1);
        expect(market.page({ limit: 10, cursor: scroll })).toBeDefined();
    });

    it('forgets a saved order ten minutes after its last use and keeps one that is still being read', () => {
        const { market, advance } = createMarket({ stocks: createStocks(60) });
        const abandoned = market.page({ limit: 10 })!.nextCursor!;
        let reading = market.page({ limit: 10, sort: 'name' })!.nextCursor!;

        for (let minute = 0; minute < 3; minute += 1) {
            advance(4 * 60 * 1000);
            reading = market.page({ limit: 10, cursor: reading })!.nextCursor!;
        }

        expect(market.stats().savedOrders).toBe(1);
        expect(market.page({ limit: 10, cursor: abandoned })).toBeUndefined();
        expect(market.page({ limit: 10, cursor: reading })).toBeDefined();

        advance(10 * 60 * 1000);
        expect(market.page({ limit: 10, cursor: reading })).toBeDefined();
        advance(10 * 60 * 1000 + 1);
        expect(market.page({ limit: 10, cursor: reading })).toBeUndefined();
        expect(market.stats().savedOrders).toBe(0);
    });

    it('saves no order for a result that fits on one page', () => {
        const { market } = liveMarket(150);

        expect(market.page({ q: 'apple', limit: 10 })!.nextCursor).toBeNull();
        expect(market.page({ limit: 100 })!.nextCursor).not.toBeNull();
        expect(market.page({ limit: 100, paged: false })!.nextCursor).toBeNull();
        expect(market.stats().savedOrders).toBe(1);
    });
});

describe('markets overview', () => {
    const stocks = createStocks(5_000, 'test');
    const market = new Market({ stocks, now: () => THURSDAY_MIDDAY_SESSION, seed: 'test' });
    const overview = market.overview();

    it('lists the five biggest gainers and losers of the day', () => {
        const gains = overview.gainers.map(basisPoints);
        const drops = overview.losers.map(basisPoints);
        const best = market.page({ sort: 'gain', limit: 5 })!.items;

        expect(gains).toHaveLength(5);
        expect(drops).toHaveLength(5);
        expect(gains).toEqual([...gains].sort((a, b) => b - a));
        expect(drops).toEqual([...drops].sort((a, b) => a - b));
        expect(gains.every((change) => change > 0)).toBe(true);
        expect(drops.every((change) => change < 0)).toBe(true);
        expect(overview.gainers.map((item) => item.symbol)).toEqual(
            best.map((item) => item.symbol)
        );
    });

    it('lists the five most traded stocks', () => {
        const volumes = overview.mostActive.map((item) => item.volume);
        const busiest = Math.max(...everyPage(market, { limit: 100 }).items.map((i) => i.volume));

        expect(volumes).toHaveLength(5);
        expect(volumes).toEqual([...volumes].sort((a, b) => b - a));
        expect(volumes[0]).toBe(busiest);
    });

    it('counts sectors in the display order, and they add up to the market', () => {
        expect(overview.sectors.map((sector) => sector.id)).toEqual([...SECTORS]);
        expect(overview.sectors.reduce((sum, sector) => sum + sector.count, 0)).toBe(5_000);
        expect(overview.total).toBe(5_000);
        expect(overview.asOf).toBe(new Date(THURSDAY_MIDDAY_SESSION).toISOString());
    });

    it('leaves out sectors with no stocks in a small market', () => {
        const small = new Market({ stocks: STOCKS, now: () => THURSDAY_MIDDAY_SESSION });
        const ids = small.overview().sectors.map((sector) => sector.id);

        expect(ids).toEqual([
            'technology',
            'communication',
            'consumerDiscretionary',
            'consumerStaples',
            'financials',
            'industrials'
        ]);
    });

    it('still has gainers and losers when it starts while the market is closed', () => {
        const saturday = Date.UTC(2026, 0, 17, 15);
        const closed = new Market({ stocks, now: () => saturday, seed: 'test' }).overview();

        expect(closed.gainers).toHaveLength(5);
        expect(closed.losers).toHaveLength(5);
        expect(closed.gainers.every((stock) => basisPoints(stock) > 0)).toBe(true);
        expect(closed.losers.every((stock) => basisPoints(stock) < 0)).toBe(true);
        expect(closed.mostActive).toHaveLength(5);
    });
});
