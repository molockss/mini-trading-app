'use client';

import type { Direction, LiveQuote, Period, PricePoint } from '@trading/core';
import { formatPrice, toDecimal } from '@trading/core';
import { colors, withAlpha } from '@trading/tokens';
import type { IChartApi, IPriceLine, ISeriesApi, Time, UTCTimestamp } from 'lightweight-charts';
import { AreaSeries, ColorType, LineStyle, createChart } from 'lightweight-charts';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useResolvedTheme } from '@/lib/theme';

interface PriceChartProps {
    points: readonly PricePoint[];
    period: Period;
    direction: Direction;
    live?: LiveQuote | undefined;
    label: string;
    className?: string;
}

interface Tooltip {
    left: number;
    price: number;
    time: number;
}

const TIME_FORMATS: Record<Period, Intl.DateTimeFormatOptions> = {
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
    '1M': { weekday: 'short', day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { day: 'numeric', month: 'short', year: 'numeric' },
    ALL: { day: 'numeric', month: 'short', year: 'numeric' }
};

const TICK_FORMATS: Record<Period, Intl.DateTimeFormatOptions> = {
    '1D': { hour: 'numeric' },
    '1W': { weekday: 'short' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { month: 'short' },
    ALL: { year: 'numeric' }
};

const TOOLTIP_WIDTH = 168;

function toSeconds(ms: number): UTCTimestamp {
    return Math.floor(ms / 1000) as UTCTimestamp;
}

function formatTime(seconds: number, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat('en-US', options).format(seconds * 1000);
}

export function PriceChart({ points, period, direction, live, label, className }: PriceChartProps) {
    const container = useRef<HTMLDivElement>(null);
    const chart = useRef<IChartApi | null>(null);
    const series = useRef<ISeriesApi<'Area'> | null>(null);
    const baseline = useRef<IPriceLine | null>(null);
    const lastTime = useRef<UTCTimestamp | null>(null);
    const [tooltip, setTooltip] = useState<Tooltip | null>(null);
    const theme = useResolvedTheme();

    useEffect(() => {
        if (!container.current) return;
        const created = createChart(container.current, {
            autoSize: true,
            handleScroll: false,
            handleScale: false,
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                fontSize: 12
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
                price: Math.round(value.value * 100),
                time: param.time
            });
        });
        chart.current = created;
        series.current = area;
        return () => {
            created.remove();
            chart.current = null;
            series.current = null;
            baseline.current = null;
        };
    }, []);

    useEffect(() => {
        const palette = colors[theme];
        const line = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
            direction
        ];
        chart.current?.applyOptions({
            layout: { textColor: palette.textWeak },
            crosshair: { vertLine: { color: palette.border } }
        });
        series.current?.applyOptions({
            lineColor: line,
            topColor: withAlpha(line, 0.16),
            bottomColor: withAlpha(line, 0),
            crosshairMarkerBackgroundColor: line,
            crosshairMarkerBorderColor: palette.surface
        });
        baseline.current?.applyOptions({ color: palette.textDisabled });
    }, [theme, direction]);

    useEffect(() => {
        if (!chart.current || !series.current) return;
        const data: Array<{ time: UTCTimestamp; value: number }> = [];
        for (const point of points) {
            const time = toSeconds(point.t);
            const previous = data.at(-1);
            if (previous && time <= previous.time) continue;
            data.push({ time, value: toDecimal(point.p) });
        }
        series.current.setData(data);
        lastTime.current = data.at(-1)?.time ?? null;

        if (baseline.current) {
            series.current.removePriceLine(baseline.current);
            baseline.current = null;
        }
        const first = data[0];
        if (period === '1D' && first) {
            baseline.current = series.current.createPriceLine({
                price: first.value,
                color: colors[theme].textDisabled,
                lineStyle: LineStyle.Dashed,
                lineWidth: 1,
                axisLabelVisible: false
            });
        }

        chart.current.applyOptions({
            timeScale: {
                tickMarkFormatter: (time: Time) =>
                    typeof time === 'number' ? formatTime(time, TICK_FORMATS[period]) : ''
            }
        });
        chart.current.timeScale().fitContent();
    }, [points, period, theme]);

    useEffect(() => {
        if (!series.current || !live || lastTime.current === null) return;
        const tickTime = toSeconds(live.ts);
        const time = period === '1D' && tickTime > lastTime.current ? tickTime : lastTime.current;
        series.current.update({ time, value: toDecimal(live.price) });
        lastTime.current = time;
    }, [live, period]);

    return (
        <figure
            role="img"
            aria-label={label}
            className={cn('relative h-60 w-full lg:h-80', className)}
        >
            <div ref={container} className="absolute inset-0" />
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
                        {formatTime(tooltip.time, TIME_FORMATS[period])}
                    </div>
                </div>
            )}
        </figure>
    );
}
