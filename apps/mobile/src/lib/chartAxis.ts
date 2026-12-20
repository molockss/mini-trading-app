import type { Period, PricePoint } from '@trading/core';
import { formatPrice } from '@trading/core';
import type { Locale } from '@trading/translations';
import { dateLocale } from '@trading/translations';

export const AXIS_TIME: Record<Period, Intl.DateTimeFormatOptions> = {
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', day: 'numeric' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { month: 'short', year: 'numeric' },
    '5Y': { month: 'short', year: 'numeric' }
};

export interface ChartAxis {
    high: string;
    low: string;
    start: string;
    end: string | undefined;
}

export function chartAxis(
    points: readonly PricePoint[],
    period: Period,
    locale: Locale,
    baseline?: number,
    timeZone?: string
): ChartAxis | undefined {
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return undefined;

    const prices = points.map((point) => point.p);
    const scaled = baseline === undefined ? prices : [...prices, baseline];
    const tag = dateLocale(locale);
    const time = new Intl.DateTimeFormat(tag, { ...AXIS_TIME[period], timeZone });
    const day = new Intl.DateTimeFormat('en-CA', { timeZone });
    const crossesMidnight = period === '1D' && day.format(first.t) !== day.format(last.t);
    const startTime = crossesMidnight
        ? new Intl.DateTimeFormat(tag, { weekday: 'short', ...AXIS_TIME[period], timeZone })
        : time;

    return {
        high: formatPrice(Math.max(...scaled)),
        low: formatPrice(Math.min(...scaled)),
        start: startTime.format(first.t),
        end: points.length > 1 ? time.format(last.t) : undefined
    };
}
