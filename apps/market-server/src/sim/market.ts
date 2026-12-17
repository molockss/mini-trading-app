import { randomUUID } from 'node:crypto';
import type {
    History,
    MarketOverview,
    MarketStatus,
    Period,
    Portfolio,
    PricePoint,
    Quote,
    Sector,
    StockDetail,
    StockPage,
    StockSort,
    StockSummary
} from '@trading/core';
import { OVERVIEW_LIST_SIZE, SECTORS, priceChange } from '@trading/core';
import type { StockSeed } from '../stocks';
import type { Random } from './prng';
import { createRandom, gaussian } from './prng';
import type { SortKeys } from './ranking';
import { searchRank, sortByKeys } from './ranking';
import type { Anchors } from './series';
import {
    DAY_MS,
    HISTORY_DAYS,
    INTRADAY_STEPS,
    createAnchors,
    intradayPath,
    toMinorUnits
} from './series';
import { lastCloseAt, sessionAt } from './session';

const LIVE_SAMPLE_MS = 5 * 60 * 1000;
const LIVE_RETENTION_MS = 30 * DAY_MS;
const FULL_RETENTION_MARKET_SIZE = 100;
const MAX_POINTS = 300;
const SPARKLINE_POINTS = 32;
const TICK_VOLATILITY = 0.00012;
const MEAN_REVERSION = 0.0005;
const MOVE_PROBABILITY = 0.1;
const STEP_MS = DAY_MS / INTRADAY_STEPS;
const LAST_STEP = HISTORY_DAYS * INTRADAY_STEPS;
const MAX_SAVED_ORDERS = 200;
const DEMO_POSITIONS = [
    { symbol: 'AAPL', quantity: 30_000_000, costRatio: 0.82 },
    { symbol: 'MSFT', quantity: 2_500_000, costRatio: 0.9 },
    { symbol: 'NVDA', quantity: 40_000_000, costRatio: 0.7 },
    { symbol: 'KO', quantity: 50_000_000, costRatio: 1.04 },
    { symbol: 'UBER', quantity: 34_100, costRatio: 0.88 }
] as const;

const WINDOWS: Record<Period, { days: number; stride: number }> = {
    '1D': { days: 1, stride: 1 },
    '1W': { days: 7, stride: 8 },
    '1M': { days: 30, stride: 32 },
    '3M': { days: 90, stride: 64 },
    '1Y': { days: 365, stride: INTRADAY_STEPS },
    ALL: { days: HISTORY_DAYS, stride: INTRADAY_STEPS * 7 }
};

interface Instrument {
    key: string;
    stock: StockSeed;
    symbol: string;
    name: string;
    volume: number;
    anchors: Anchors;
    paths: Map<number, number[]>;
    live: PricePoint[];
    charted: boolean;
    price: number;
    previousClose: number;
    random: Random;
}

export interface MarketOptions {
    stocks: readonly StockSeed[];
    now?: () => number;
    seed?: string;
    alwaysOpen?: boolean;
}

export interface StockFilter {
    q?: string | undefined;
    sort?: StockSort | undefined;
    sector?: Sector | undefined;
}

export interface PageRequest extends StockFilter {
    cursor?: string | undefined;
    limit: number;
}

export class Market {
    private readonly instruments = new Map<string, Instrument>();
    private readonly orders = new Map<string, readonly Instrument[]>();
    private readonly startedAt: number;
    private readonly now: () => number;
    private readonly random: Random;
    private readonly alwaysOpen: boolean;
    private closedAt: number;

    constructor(options: MarketOptions) {
        const seed = options.seed ?? 'market';
        this.now = options.now ?? Date.now;
        this.startedAt = this.now();
        this.alwaysOpen = options.alwaysOpen ?? false;
        this.closedAt = lastCloseAt(this.startedAt);
        this.random = createRandom(`${seed}:ticks`);
        const closeStep = Math.round((this.closedAt - this.anchorTime(0)) / STEP_MS);
        const startedClosed = this.session().status === 'closed';
        const charted = options.stocks.length <= FULL_RETENTION_MARKET_SIZE;
        for (const stock of options.stocks) {
            const key = `${seed}:${stock.symbol}`;
            const instrument: Instrument = {
                key,
                stock,
                symbol: stock.symbol.toLowerCase(),
                name: stock.name.toLowerCase(),
                volume: Math.round(
                    stock.sharesOutstanding * (0.002 + createRandom(`${key}:volume`)() * 0.01)
                ),
                anchors: createAnchors(key, stock.basePrice, stock.dailyVolatility),
                paths: new Map(),
                live: [],
                charted,
                price: stock.basePrice,
                previousClose: 0,
                random: createRandom(`${key}:live`)
            };
            instrument.previousClose = toMinorUnits(
                startedClosed ? instrument.price : this.priceAtStep(instrument, closeStep)
            );
            this.instruments.set(stock.symbol, instrument);
        }
    }

    get size(): number {
        return this.instruments.size;
    }

    has(symbol: string): boolean {
        return this.instruments.has(symbol);
    }

    session(): MarketStatus {
        return sessionAt(this.now(), this.alwaysOpen);
    }

    quote(symbol: string): Quote | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        return { symbol, price: toMinorUnits(instrument.price), ts: this.now() };
    }

    step(): string[] {
        const ts = this.now();
        this.rollClose(ts);
        if (this.session().status === 'closed') return [];

        const moved: string[] = [];
        for (const [symbol, instrument] of this.instruments) {
            if (this.random() > MOVE_PROBABILITY) continue;
            const before = toMinorUnits(instrument.price);
            const pull = (instrument.stock.basePrice - instrument.price) * MEAN_REVERSION;
            const shock = Math.exp(TICK_VOLATILITY * gaussian(instrument.random));
            instrument.price = Math.max(0.01, (instrument.price + pull) * shock);
            this.record(instrument, ts);
            if (toMinorUnits(instrument.price) !== before) moved.push(symbol);
        }
        return moved;
    }

    page({ cursor, limit, ...filter }: PageRequest): StockPage | undefined {
        const [id = '', offset = ''] = cursor?.split(':') ?? [randomUUID(), '0'];
        const order = cursor === undefined ? this.ranked(filter) : this.orders.get(id);
        const start = Number(offset);
        if (!order || !Number.isInteger(start) || start < 0) return undefined;

        const end = start + limit;
        const hasMore = end < order.length;
        if (hasMore) this.remember(id, order);
        return {
            items: order.slice(start, end).map((instrument) => this.summary(instrument)),
            nextCursor: hasMore ? `${id}:${end}` : null,
            total: order.length
        };
    }

    overview(): MarketOverview {
        const all = [...this.instruments.values()];
        const top = (sort: StockSort, listed: Instrument[] = all) =>
            sortByKeys(listed, (instrument) => this.sortKeys(instrument, sort))
                .slice(0, OVERVIEW_LIST_SIZE)
                .map((instrument) => this.summary(instrument));
        const count = (sector: Sector) =>
            all.filter((instrument) => instrument.stock.sector === sector).length;
        return {
            gainers: top(
                'gain',
                all.filter((instrument) => this.changeBasisPoints(instrument) > 0)
            ),
            losers: top(
                'drop',
                all.filter((instrument) => this.changeBasisPoints(instrument) < 0)
            ),
            mostActive: top('active'),
            sectors: SECTORS.map((id) => ({ id, count: count(id) })).filter(
                (sector) => sector.count > 0
            ),
            total: all.length,
            asOf: new Date(this.now()).toISOString()
        };
    }

    bySymbols(symbols: readonly string[]): StockSummary[] {
        return symbols.flatMap((symbol) => {
            const instrument = this.instruments.get(symbol);
            return instrument ? [this.summary(instrument)] : [];
        });
    }

    movers(limit: number): StockSummary[] {
        const move = (instrument: Instrument) =>
            Math.abs(
                priceChange(toMinorUnits(instrument.price), instrument.previousClose).basisPoints
            );
        return [...this.instruments.values()]
            .sort((a, b) => move(b) - move(a))
            .slice(0, limit)
            .map((instrument) => this.summary(instrument));
    }

    detail(symbol: string): StockDetail | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        instrument.charted = true;
        const { sparkline: _sparkline, marketCap, volume, ...summary } = this.summary(instrument);
        const day = this.points(instrument, '1D').map((point) => point.p);
        const year = this.points(instrument, '1Y').map((point) => point.p);
        const dayHigh = Math.max(...day);
        const dayLow = Math.min(...day);
        return {
            ...summary,
            about: instrument.stock.about,
            stats: {
                dayHigh,
                dayLow,
                yearHigh: Math.max(dayHigh, ...year),
                yearLow: Math.min(dayLow, ...year),
                volume,
                marketCap
            }
        };
    }

    portfolio(): Portfolio {
        return {
            holdings: DEMO_POSITIONS.flatMap(({ symbol, quantity, costRatio }) => {
                const instrument = this.instruments.get(symbol);
                if (!instrument) return [];
                const averageCost = toMinorUnits(instrument.stock.basePrice * costRatio);
                return [{ symbol, quantity, averageCost }];
            })
        };
    }

    history(symbol: string, period: Period): History | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        instrument.charted = true;
        return { symbol, period, points: this.points(instrument, period) };
    }

    private summary(instrument: Instrument): StockSummary {
        const { stock } = instrument;
        const day = this.points(instrument, '1D');
        return {
            symbol: stock.symbol,
            name: stock.name,
            exchange: stock.exchange,
            sector: stock.sector,
            currency: 'USD',
            price: toMinorUnits(instrument.price),
            previousClose: instrument.previousClose,
            marketCap: this.marketCap(instrument),
            volume: instrument.volume,
            sparkline: downsample(day, SPARKLINE_POINTS).map((point) => point.p),
            updatedAt: this.now()
        };
    }

    private ranked({ q = '', sort, sector }: StockFilter): Instrument[] {
        const needle = q.trim().toLowerCase();
        const listed = [...this.instruments.values()].filter(
            (instrument) => !sector || instrument.stock.sector === sector
        );
        if (!needle) {
            return sort
                ? sortByKeys(listed, (instrument) => this.sortKeys(instrument, sort))
                : listed;
        }

        const ranks = new Map<Instrument, number>();
        for (const instrument of listed) {
            const rank = searchRank(needle, instrument.symbol, instrument.name);
            if (rank !== undefined) ranks.set(instrument, rank);
        }
        return sortByKeys([...ranks.keys()], (instrument) =>
            sort
                ? this.sortKeys(instrument, sort)
                : [ranks.get(instrument)!, -this.marketCap(instrument), instrument.symbol]
        );
    }

    private sortKeys(instrument: Instrument, sort: StockSort): SortKeys {
        const { symbol } = instrument;
        switch (sort) {
            case 'gain':
                return [-this.changeBasisPoints(instrument), symbol];
            case 'drop':
                return [this.changeBasisPoints(instrument), symbol];
            case 'active':
                return [-instrument.volume, symbol];
            case 'marketCap':
                return [-this.marketCap(instrument), symbol];
            case 'name':
                return [instrument.name, symbol];
        }
    }

    private changeBasisPoints(instrument: Instrument): number {
        return priceChange(toMinorUnits(instrument.price), instrument.previousClose).basisPoints;
    }

    private marketCap(instrument: Instrument): number {
        return Math.round(instrument.stock.sharesOutstanding * toMinorUnits(instrument.price));
    }

    private remember(id: string, order: readonly Instrument[]) {
        this.orders.delete(id);
        this.orders.set(id, order);
        if (this.orders.size > MAX_SAVED_ORDERS) {
            this.orders.delete(this.orders.keys().next().value!);
        }
    }

    private rollClose(ts: number) {
        const close = lastCloseAt(ts);
        if (close <= this.closedAt) return;
        this.closedAt = close;
        for (const instrument of this.instruments.values()) {
            instrument.previousClose = toMinorUnits(instrument.price);
        }
    }

    private record(instrument: Instrument, ts: number) {
        const last = instrument.live.at(-1);
        if (last && ts - last.t < LIVE_SAMPLE_MS) return;
        instrument.live.push({ t: ts, p: toMinorUnits(instrument.price) });
        const cutoff = ts - (instrument.charted ? LIVE_RETENTION_MS : DAY_MS);
        while (instrument.live[0] && instrument.live[0].t < cutoff) instrument.live.shift();
    }

    private path(instrument: Instrument, day: number): number[] {
        let path = instrument.paths.get(day);
        if (!path) {
            path = intradayPath(
                instrument.key,
                day,
                instrument.anchors(day),
                instrument.anchors(day + 1),
                instrument.stock.dailyVolatility
            );
            instrument.paths.set(day, path);
        }
        return path;
    }

    private priceAtStep(instrument: Instrument, step: number): number {
        const day = Math.floor(step / INTRADAY_STEPS);
        const offset = step % INTRADAY_STEPS;
        return offset === 0 ? instrument.anchors(day) : this.path(instrument, day)[offset]!;
    }

    private points(instrument: Instrument, period: Period): PricePoint[] {
        const now = this.now();
        const { days, stride } = WINDOWS[period];
        const from = now - days * DAY_MS;
        const points: PricePoint[] = [];

        const firstStep = Math.max(0, Math.ceil((from - this.anchorTime(0)) / STEP_MS));
        const alignedFirst = Math.ceil(firstStep / stride) * stride;
        for (let step = alignedFirst; step < LAST_STEP; step += stride) {
            points.push({
                t: Math.round(this.anchorTime(0) + step * STEP_MS),
                p: toMinorUnits(this.priceAtStep(instrument, step))
            });
        }

        const liveStride = Math.max(1, Math.round((stride * STEP_MS) / LIVE_SAMPLE_MS));
        const live = instrument.live.filter((point) => point.t >= from);
        for (let index = 0; index < live.length; index += liveStride) points.push(live[index]!);

        const sampled = downsample(points, MAX_POINTS - 1);
        const current = { t: now, p: toMinorUnits(instrument.price) };
        const tail = sampled.at(-1);
        if (tail && tail.t >= now) sampled.pop();
        return [...sampled, current];
    }

    private anchorTime(day: number): number {
        return this.startedAt - (HISTORY_DAYS - day) * DAY_MS;
    }
}

function downsample<T>(items: T[], limit: number): T[] {
    if (items.length <= limit) return items;
    const result: T[] = [];
    const step = (items.length - 1) / (limit - 1);
    for (let index = 0; index < limit; index += 1) result.push(items[Math.round(index * step)]!);
    return result;
}
