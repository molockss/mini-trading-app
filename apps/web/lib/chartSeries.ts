import type { PricePoint } from '@trading/core';
import { toDecimal } from '@trading/core';

const LONE_POINT_LEAD_SECONDS = 60;

export interface ChartPoint {
    time: number;
    value: number;
}

export function chartSeries(points: readonly PricePoint[]): ChartPoint[] {
    const series: ChartPoint[] = [];
    for (const point of points) {
        const time = Math.floor(point.t / 1000);
        const previous = series.at(-1);
        if (previous && time <= previous.time) continue;
        series.push({ time, value: toDecimal(point.p) });
    }
    const only = series[0];
    if (only && series.length === 1) {
        return [{ time: only.time - LONE_POINT_LEAD_SECONDS, value: only.value }, only];
    }
    return series;
}
