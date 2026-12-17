'use client';

import type { Direction, LiveQuote, Period, PricePoint } from '@trading/core';
import { PERIODS, formatPrice, toDecimal, toMinorUnits } from '@trading/core';
import { colors, withAlpha } from '@trading/tokens';
import type { IChartApi, IPriceLine, ISeriesApi, Time, UTCTimestamp } from 'lightweight-charts';
import { AreaSeries, ColorType, LineStyle, createChart } from 'lightweight-charts';
import { useLocale } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import { dateLocale } from '@trading/translations';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useResolvedTheme } from '@/lib/theme';

interface PriceChartProps {
    points: readonly PricePoint[];
    period: Period;
    direction: Direction;
    live?: LiveQuote | undefined;
    label: string;
    baseline?: number | undefined;
    compact?: boolean;
    baselineLabel?: string;
    className?: string;
}

interface Tooltip {
    left: number;
    price: number;
    time: number;
}

interface Overlay {
    x: number;
    y: number;
    baselineY: number | null;
}

type Formatters = Record<Period, Intl.DateTimeFormat>;

type FormatterOptions = Record<Period, Intl.DateTimeFormatOptions>;

function formatters(options: FormatterOptions): (locale: Locale) => Formatters {
    const cache = new Map<Locale, Formatters>();
    return (locale) => {
        const cached = cache.get(locale);
        if (cached) return cached;
        const built = Object.fromEntries(
            PERIODS.map((period) => [
                period,
                new Intl.DateTimeFormat(dateLocale(locale), options[period])
            ])
        ) as Formatters;
        cache.set(locale, built);
        return built;
    };
}

const tooltipTime = formatters({
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
    '1M': { weekday: 'short', day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { day: 'numeric', month: 'short', year: 'numeric' },
    ALL: { day: 'numeric', month: 'short', year: 'numeric' }
});

const axisTime = formatters({
    '1D': { hour: 'numeric' },
    '1W': { weekday: 'short' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { month: 'short' },
    ALL: { year: 'numeric' }
});

const TOOLTIP_WIDTH = 168;
const LINE_COLOR = { up: 'positive', down: 'negative', flat: 'textWeak' } as const;
const GRADIENT_FILL = { top: 0.16, bottom: 0 };
const FLAT_FILL = { top: 0.1, bottom: 0.1 };

function toSeconds(ms: number): UTCTimestamp {
    return Math.floor(ms / 1000) as UTCTimestamp;
}

export function PriceChart({
    points,
    period,
    direction,
    live,
    label,
    baseline,
    compact = false,
    baselineLabel = '',
    className
}: PriceChartProps) {
    const locale = useLocale();
    const container = useRef<HTMLDivElement>(null);
    const chart = useRef<IChartApi | null>(null);
    const series = useRef<ISeriesApi<'Area'> | null>(null);
    const baselineLine = useRef<IPriceLine | null>(null);
    const drawn = useRef('');
    const lastPoint = useRef<{ time: UTCTimestamp; at: number } | null>(null);
    const [tooltip, setTooltip] = useState<Tooltip | null>(null);
    const [overlay, setOverlay] = useState<Overlay | null>(null);
    const theme = useResolvedTheme();
    const basePrice = baseline ?? points[0]?.p;

    useEffect(() => {
        if (!container.current) return;
        const created = createChart(container.current, {
            autoSize: true,
            handleScroll: false,
            handleScale: false,
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                fontSize: 12,
                attributionLogo: false
            },
            grid: { vertLines: { visible: false }, horzLines: { visible: false } },
            rightPriceScale: { borderVisible: false },
            timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true },
            crosshair: {
                horzLine: { visible: false, labelVisible: false },
                vertLine: { labelVisible: false, style: LineStyle.Solid, width: 1 }
            }
        });
        const area = created.addSeries(AreaSeries, {
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerRadius: 4
        });
        created.subscribeCrosshairMove((param) => {
            const value = param.seriesData.get(area);
            if (!param.point || typeof param.time !== 'number' || !value || !('value' in value)) {
                setTooltip(null);
                return;
            }
            const width = created.timeScale().width();
            setTooltip({
                left: Math.min(
                    Math.max(param.point.x - TOOLTIP_WIDTH / 2, 0),
                    width - TOOLTIP_WIDTH
                ),
                price: toMinorUnits(value.value),
                time: param.time
            });
        });
        chart.current = created;
        series.current = area;
        return () => {
            created.remove();
            chart.current = null;
            series.current = null;
            baselineLine.current = null;
            drawn.current = '';
        };
    }, []);

    useEffect(() => {
        const palette = colors[theme];
        const line = palette[LINE_COLOR[direction]];
        const fill = compact ? FLAT_FILL : GRADIENT_FILL;
        chart.current?.applyOptions({
            layout: { textColor: palette.textWeak },
            rightPriceScale: { visible: !compact },
            crosshair: { vertLine: { color: palette.border } }
        });
        series.current?.applyOptions({
            lineColor: line,
            topColor: withAlpha(line, fill.top),
            bottomColor: withAlpha(line, fill.bottom),
            crosshairMarkerBackgroundColor: line,
            crosshairMarkerBorderColor: palette.surface
        });
    }, [theme, direction, compact]);

    useEffect(() => {
        if (!chart.current || !series.current) return;
        const data: Array<{ time: UTCTimestamp; value: number }> = [];
        for (const point of points) {
            const time = toSeconds(point.t);
            const previous = data.at(-1);
            if (previous && time <= previous.time) continue;
            data.push({ time, value: toDecimal(point.p) });
        }
        const last = data.at(-1);
        const shape = `${period}:${data.length}:${data[0]?.time}:${last?.time}`;
        if (last && shape === drawn.current) {
            series.current.update(last);
            return;
        }
        drawn.current = shape;
        series.current.setData(data);
        lastPoint.current = last ? { time: last.time, at: points.at(-1)!.t } : null;

        chart.current.applyOptions({
            timeScale: {
                tickMarkFormatter: (time: Time) =>
                    typeof time === 'number' ? axisTime(locale)[period].format(time * 1000) : ''
            }
        });
        chart.current.timeScale().fitContent();
    }, [points, period, locale]);

    useEffect(() => {
        if (!compact) return;
        const place = () => {
            const last = points.at(-1);
            const drawnLast = lastPoint.current;
            if (!chart.current || !series.current || !last || !drawnLast) return;
            const x = chart.current.timeScale().timeToCoordinate(drawnLast.time);
            const y = series.current.priceToCoordinate(toDecimal(last.p));
            const baselineY =
                period === '1D' && basePrice !== undefined
                    ? series.current.priceToCoordinate(toDecimal(basePrice))
                    : null;
            setOverlay(x === null || y === null ? null : { x, y, baselineY });
        };
        const frame = requestAnimationFrame(place);
        const scale = chart.current?.timeScale();
        scale?.subscribeSizeChange(place);
        return () => {
            cancelAnimationFrame(frame);
            scale?.unsubscribeSizeChange(place);
        };
    }, [points, period, basePrice, compact]);

    useEffect(() => {
        if (!series.current || period !== '1D' || basePrice === undefined) return;
        const area = series.current;
        const line = area.createPriceLine({
            price: toDecimal(basePrice),
            color: colors[theme].textDisabled,
            lineStyle: LineStyle.Dashed,
            lineWidth: 1,
            axisLabelVisible: false
        });
        baselineLine.current = line;
        return () => {
            if (baselineLine.current === line) area.removePriceLine(line);
        };
    }, [basePrice, period, theme]);

    useEffect(() => {
        const last = lastPoint.current;
        if (!series.current || !live || !last || live.ts < last.at) return;
        series.current.update({ time: last.time, value: toDecimal(live.price) });
    }, [live, points]);

    return (
        <figure
            role="img"
            aria-label={label}
            dir="ltr"
            className={cn('relative h-60 w-full lg:h-80', className)}
        >
            <div ref={container} className="absolute inset-0" />
            {compact && overlay && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    {baselineLabel && overlay.baselineY !== null && (
                        <span
                            style={{ top: overlay.baselineY }}
                            className="absolute right-0 -translate-y-full pb-0.5 text-[11px] leading-4 text-text-weak"
                        >
                            {baselineLabel}
                        </span>
                    )}
                    <span
                        style={{ left: overlay.x, top: overlay.y }}
                        className={cn(
                            'absolute size-2.5 -translate-x-full -translate-y-1/2 rounded-full border-2 border-background',
                            {
                                'bg-positive': direction === 'up',
                                'bg-negative': direction === 'down',
                                'bg-text-weak': direction === 'flat'
                            }
                        )}
                    />
                </div>
            )}
            {tooltip && (
                <div
                    aria-hidden="true"
                    style={{ left: tooltip.left, width: TOOLTIP_WIDTH }}
                    className="pointer-events-none absolute top-0 z-10 rounded-md border border-border bg-surface-raised px-3 py-2 text-center shadow-raised"
                >
                    <div className="text-[16px] leading-6 font-semibold tabular-nums">
                        {formatPrice(tooltip.price)}
                    </div>
                    <div className="text-[12px] leading-4 text-text-weak">
                        {tooltipTime(locale)[period].format(tooltip.time * 1000)}
                    </div>
                </div>
            )}
        </figure>
    );
}
