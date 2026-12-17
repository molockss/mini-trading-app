import type { History, Holding, Period, PricePoint } from './contracts';
import type { PriceChange } from './money';
import { priceChange } from './money';
import { positionValue } from './portfolio';
import { DEFAULT_PERIOD } from './stockDetail';

export interface PortfolioSeries {
    points: readonly PricePoint[];
    base: number;
    change: PriceChange;
    period: Period;
}

function priceAt(points: readonly PricePoint[], t: number, from: number): [number, number] {
    let index = from;
    while (index + 1 < points.length && points[index + 1]!.t <= t) index += 1;
    return [points[index]!.p, index];
}

export function portfolioCost(holdings: readonly Holding[]): number {
    return holdings.reduce(
        (total, holding) => total + positionValue(holding.quantity, holding.averageCost),
        0
    );
}

export function portfolioSeries(
    holdings: readonly Holding[],
    histories: readonly History[],
    liveValue: number,
    previousCloseValue?: number
): PortfolioSeries | undefined {
    const period = histories[0]?.period;
    if (!period || holdings.length === 0) return undefined;

    const bySymbol = new Map(histories.map((history) => [history.symbol, history.points]));
    const series = holdings.map((holding) => bySymbol.get(holding.symbol));
    if (series.some((points) => !points || points.length === 0)) return undefined;
    if (histories.some((history) => history.period !== period)) return undefined;

    const timeline = series.reduce((longest, points) =>
        points!.length > longest!.length ? points : longest
    )!;
    const cursors = series.map(() => 0);
    const points = timeline.map(({ t }) => ({
        t,
        p: holdings.reduce((total, holding, index) => {
            const [price, cursor] = priceAt(series[index]!, t, cursors[index]!);
            cursors[index] = cursor;
            return total + positionValue(holding.quantity, price);
        }, 0)
    }));

    const base =
        period === DEFAULT_PERIOD && previousCloseValue !== undefined
            ? previousCloseValue
            : points[0]!.p;
    const last = points.at(-1)!;
    return {
        points: [...points.slice(0, -1), { t: last.t, p: liveValue }],
        base,
        change: priceChange(liveValue, base),
        period
    };
}
