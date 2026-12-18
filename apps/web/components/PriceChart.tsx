'use client';

import type { Direction, LiveQuote, Period, PricePoint } from '@trading/core';
import { DEFAULT_PERIOD, formatPrice, toDecimal, toMinorUnits } from '@trading/core';
import { colors, withAlpha } from '@trading/tokens';
import type { IChartApi, IPriceLine, ISeriesApi, Time, UTCTimestamp } from 'lightweight-charts';
import { AreaSeries, ColorType, LineStyle, createChart } from 'lightweight-charts';
import { useLocale } from '@trading/core/react';
import { useEffect, useRef, useState } from 'react';
import { chartSeries } from '@/lib/chartSeries';
import { axisTime, tooltipTime } from '@/lib/chartTime';
import { cn } from '@/lib/cn';
import { useResolvedTheme } from '@/lib/theme';

export interface PriceChartProps {
    points: readonly PricePoint[];
    period: Period;
    direction: Direction;
    live?: LiveQuote | undefined;
    label: string;
    baseline?: number | undefined;
    compact?: boolean;
    stale?: boolean;
    baselineLabel?: string;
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

const TOOLTIP_WIDTH = 168;
const LINE_COLOR = { up: 'positive', down: 'negative', flat: 'textWeak' } as const;
const GRADIENT_FILL = { top: 0.16, bottom: 0 };
const FLAT_FILL = { top: 0.1, bottom: 0.1 };

export function PriceChart({
    points,
    period,
    direction,
    live,
    label,
    baseline,
    compact = false,
    stale = false,
    baselineLabel = ''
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
            rightPriceScale: { borderVisible: false, entireTextOnly: true },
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
        const line = stale ? palette.stale : palette[LINE_COLOR[direction]];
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
    }, [theme, direction, compact, stale]);

    useEffect(() => {
        if (!chart.current || !series.current) return;
        const data = chartSeries(points) as Array<{ time: UTCTimestamp; value: number }>;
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
                    typeof time === 'number' ? axisTime(locale, period, time) : ''
            }
        });
        chart.current.timeScale().fitContent();
    }, [points, period, locale]);

    useEffect(() => {
        if (!compact && !stale) return;
        const place = () => {
            const last = points.at(-1);
            const drawnLast = lastPoint.current;
            if (!chart.current || !series.current || !last || !drawnLast) return;
            const x = chart.current.timeScale().timeToCoordinate(drawnLast.time);
            const y = series.current.priceToCoordinate(toDecimal(last.p));
            const baselineY =
                period === DEFAULT_PERIOD && basePrice !== undefined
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
    }, [points, period, basePrice, compact, stale]);

    useEffect(() => {
        if (!series.current || period !== DEFAULT_PERIOD || basePrice === undefined) return;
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
        <figure role="img" aria-label={label} dir="ltr" className="relative size-full">
            <div ref={container} className="absolute inset-0" />
            {(compact || stale) && overlay && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
                    {baselineLabel && overlay.baselineY !== null && (
                        <span
                            style={{ top: overlay.baselineY }}
                            className="absolute right-0 -translate-y-1/2 rounded-sm bg-background px-1 text-[12px] leading-4 text-text-weak"
                        >
                            {baselineLabel}
                        </span>
                    )}
                    <span
                        style={{ left: overlay.x, top: overlay.y }}
                        className={cn(
                            'absolute size-2.5 -translate-x-full -translate-y-1/2 rounded-full border-2',
                            {
                                'border-stale bg-background': stale,
                                'border-background': !stale,
                                'bg-positive': !stale && direction === 'up',
                                'bg-negative': !stale && direction === 'down',
                                'bg-text-weak': !stale && direction === 'flat'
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
                        {tooltipTime(locale, period, tooltip.time)}
                    </div>
                </div>
            )}
        </figure>
    );
}
