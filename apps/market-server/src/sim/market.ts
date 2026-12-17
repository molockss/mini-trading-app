import type {
    History,
    Period,
    Portfolio,
    PricePoint,
    StockDetail,
    StockSummary,
    Tick
} from '@trading/core';
import type { StockSeed } from '../stocks';
import type { Random } from './prng';
import { createRandom, gaussian } from './prng';
import {
    DAY_MS,
    HISTORY_DAYS,
    INTRADAY_STEPS,
    dailyAnchors,
    intradayPath,
    toMinorUnits
} from './series';

const LIVE_SAMPLE_MS = 5 * 60 * 1000;
const LIVE_RETENTION_MS = 30 * DAY_MS;
const MAX_POINTS = 300;
const SPARKLINE_POINTS = 32;
const TICK_VOLATILITY = 0.00012;
const MEAN_REVERSION = 0.0005;
const MOVE_PROBABILITY = 0.35;
const DEMO_POSITIONS = [
    { symbol: 'AAPL', shares: 30, costRatio: 0.82 },
    { symbol: 'MSFT', shares: 15, costRatio: 0.9 },
    { symbol: 'NVDA', shares: 40, costRatio: 0.7 },
    { symbol: 'KO', shares: 50, costRatio: 1.04 },
    { symbol: 'UBER', shares: 30, costRatio: 0.88 }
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
    anchors: number[];
    paths: Map<number, number[]>;
    live: PricePoint[];
    price: number;
    random: Random;
}

export interface MarketOptions {
    stocks: readonly StockSeed[];
    now?: () => number;
    seed?: string;
}

export class Market {
    private readonly instruments = new Map<string, Instrument>();
    private readonly startedAt: number;
    private readonly now: () => number;
    private readonly random: Random;

    constructor(options: MarketOptions) {
        const seed = options.seed ?? 'market';
        this.now = options.now ?? Date.now;
        this.startedAt = this.now();
        this.random = createRandom(`${seed}:ticks`);
        for (const stock of options.stocks) {
            const key = `${seed}:${stock.symbol}`;
            this.instruments.set(stock.symbol, {
                key,
                stock,
                anchors: dailyAnchors(key, stock.basePrice, stock.dailyVolatility),
                paths: new Map(),
                live: [],
                price: stock.basePrice,
                random: createRandom(`${key}:live`)
            });
        }
    }

    has(symbol: string): boolean {
        return this.instruments.has(symbol);
    }

    quote(symbol: string): Tick | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        return { type: 'tick', symbol, price: toMinorUnits(instrument.price), ts: this.now() };
    }

    step(): Tick[] {
        const ts = this.now();
        const ticks: Tick[] = [];
        for (const [symbol, instrument] of this.instruments) {
            if (this.random() > MOVE_PROBABILITY) continue;
            const before = toMinorUnits(instrument.price);
            const target = instrument.anchors[HISTORY_DAYS]!;
            const pull = (target - instrument.price) * MEAN_REVERSION;
            const shock = Math.exp(TICK_VOLATILITY * gaussian(instrument.random));
            instrument.price = Math.max(0.01, (instrument.price + pull) * shock);
            this.record(instrument, ts);
            const after = toMinorUnits(instrument.price);
            if (after !== before) ticks.push({ type: 'tick', symbol, price: after, ts });
        }
        return ticks;
    }

    summaries(): StockSummary[] {
        return [...this.instruments.values()].map((instrument) => this.summary(instrument));
    }

    detail(symbol: string): StockDetail | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        const { sparkline: _sparkline, ...summary } = this.summary(instrument);
        const day = this.points(instrument, '1D').map((point) => point.p);
        const year = this.points(instrument, '1Y').map((point) => point.p);
        const random = createRandom(`${instrument.key}:volume`);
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
                volume: Math.round(instrument.stock.sharesOutstanding * (0.002 + random() * 0.01)),
                marketCap: Math.round(instrument.stock.sharesOutstanding * summary.price)
            }
        };
    }

    portfolio(): Portfolio {
        return {
            holdings: DEMO_POSITIONS.flatMap(({ symbol, shares, costRatio }) => {
                const instrument = this.instruments.get(symbol);
                if (!instrument) return [];
                const { previousClose } = this.summary(instrument);
                return [{ symbol, shares, averageCost: Math.round(previousClose * costRatio) }];
            })
        };
    }

    history(symbol: string, period: Period): History | undefined {
        const instrument = this.instruments.get(symbol);
        if (!instrument) return undefined;
        return { symbol, period, points: this.points(instrument, period) };
    }

    private summary(instrument: Instrument): StockSummary {
        const { stock } = instrument;
        const day = this.points(instrument, '1D');
        return {
            symbol: stock.symbol,
            name: stock.name,
            exchange: stock.exchange,
            currency: 'USD',
            price: toMinorUnits(instrument.price),
            previousClose: day[0]!.p,
            sparkline: downsample(day, SPARKLINE_POINTS).map((point) => point.p),
            updatedAt: this.now()
        };
    }

    private record(instrument: Instrument, ts: number) {
        const last = instrument.live.at(-1);
        if (last && ts - last.t < LIVE_SAMPLE_MS) return;
        instrument.live.push({ t: ts, p: toMinorUnits(instrument.price) });
        const cutoff = ts - LIVE_RETENTION_MS;
        while (instrument.live[0] && instrument.live[0].t < cutoff) instrument.live.shift();
    }

    private path(instrument: Instrument, day: number): number[] {
        let path = instrument.paths.get(day);
        if (!path) {
            path = intradayPath(
                instrument.key,
                day,
                instrument.anchors[day]!,
                instrument.anchors[day + 1]!,
                instrument.stock.dailyVolatility
            );
            instrument.paths.set(day, path);
        }
        return path;
    }

    private points(instrument: Instrument, period: Period): PricePoint[] {
        const now = this.now();
        const { days, stride } = WINDOWS[period];
        const from = now - days * DAY_MS;
        const stepMs = DAY_MS / INTRADAY_STEPS;
        const points: PricePoint[] = [];

        const firstStep = Math.max(0, Math.ceil((from - this.anchorTime(0)) / stepMs));
        const alignedFirst = Math.ceil(firstStep / stride) * stride;
        const lastStep = HISTORY_DAYS * INTRADAY_STEPS;
        for (let step = alignedFirst; step < lastStep; step += stride) {
            const day = Math.floor(step / INTRADAY_STEPS);
            const offset = step % INTRADAY_STEPS;
            const price =
                offset === 0 ? instrument.anchors[day]! : this.path(instrument, day)[offset]!;
            points.push({
                t: Math.round(this.anchorTime(0) + step * stepMs),
                p: toMinorUnits(price)
            });
        }

        const liveStride = Math.max(1, Math.round((stride * stepMs) / LIVE_SAMPLE_MS));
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
