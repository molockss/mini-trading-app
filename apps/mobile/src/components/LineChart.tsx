import type { Direction, Period, PricePoint } from '@trading/core';
import { formatPrice } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { dateLocale } from '@trading/translations';
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { baselineLabelBox } from '@/lib/baselineLabel';
import { chartAxis } from '@/lib/chartAxis';
import { chartPath, nearestIndex } from '@/lib/chartPath';
import { useIsStale } from '@/lib/stale';
import { numeric, type, useTheme } from '@/lib/theme';
import { Text } from './Text';

interface LineChartProps {
    points: readonly PricePoint[];
    period: Period;
    direction: Direction;
    label: string;
    height?: number;
    flatFill?: boolean;
    baseline?: number | undefined;
    baselineLabel?: string | undefined;
    edgeInset?: number;
}

const DEFAULT_HEIGHT = 220;
const FLAT_FILL_OPACITY = 0.1;
const LABEL_WIDTH = 150;
const AXIS_BAND = 22;
const AXIS_GAP = 8;

const TIME: Record<Period, Intl.DateTimeFormatOptions> = {
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', hour: 'numeric', minute: '2-digit' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { day: 'numeric', month: 'short', year: 'numeric' },
    '5Y': { month: 'short', year: 'numeric' }
};

export function LineChart({
    points,
    period,
    direction,
    label,
    height = DEFAULT_HEIGHT,
    flatFill,
    baseline,
    baselineLabel,
    edgeInset = 0
}: LineChartProps) {
    const palette = useTheme();
    const locale = useLocale();
    const t = useTranslate();
    const [width, setWidth] = useState(0);
    const [active, setActive] = useState<number | null>(null);
    const [axisWidth, setAxisWidth] = useState(0);
    const [labelSize, setLabelSize] = useState<{ width: number; height: number } | null>(null);
    const size = useRef({ width: 0, count: 0 });
    size.current = { width, count: points.length };

    const scrub = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_event, gesture) =>
                Math.abs(gesture.dx) > Math.abs(gesture.dy),
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (event) =>
                setActive(
                    nearestIndex(
                        event.nativeEvent.locationX,
                        size.current.width,
                        size.current.count
                    )
                ),
            onPanResponderMove: (event) =>
                setActive(
                    nearestIndex(
                        event.nativeEvent.locationX,
                        size.current.width,
                        size.current.count
                    )
                ),
            onPanResponderRelease: () => setActive(null),
            onPanResponderTerminate: () => setActive(null)
        })
    ).current;

    const path = chartPath(
        points.map((point) => point.p),
        width,
        height,
        AXIS_BAND,
        baseline
    );
    const axis = chartAxis(points, period, locale, baseline);
    const stale = useIsStale();
    const color = stale
        ? palette.stale
        : { up: palette.positive, down: palette.negative, flat: palette.textWeak }[direction];
    const index = active === null ? null : Math.min(active, points.length - 1);
    const focus = index === null ? undefined : path?.coords[index];
    const focusPoint = index === null ? undefined : points[index];
    const labelBox =
        path && labelSize
            ? baselineLabelBox(
                  {
                      coords: path.coords,
                      baselineY: path.baselineY,
                      width,
                      height,
                      band: AXIS_BAND
                  },
                  labelSize
              )
            : null;

    const axisText = [type('caption'), numeric, { color: palette.textWeak }];

    return (
        <View>
            <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={label}
                accessibilityHint={t('detail.scrubHint')}
                onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
                style={[styles.chart, { height }]}
                {...scrub.panHandlers}
            >
                {path && (
                    <Svg width={width} height={height} pointerEvents="none">
                        <Defs>
                            <LinearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                                <Stop offset="0" stopColor={color} stopOpacity={0.2} />
                                <Stop offset="1" stopColor={color} stopOpacity={0} />
                            </LinearGradient>
                        </Defs>
                        <Path
                            d={path.area}
                            fill={flatFill ? color : 'url(#chartFill)'}
                            fillOpacity={flatFill ? FLAT_FILL_OPACITY : 1}
                        />
                        {period === '1D' && (
                            <Line
                                x1={0}
                                x2={width}
                                y1={path.baselineY}
                                y2={path.baselineY}
                                stroke={palette.textDisabled}
                                strokeDasharray="2 4"
                            />
                        )}
                        <Path
                            d={path.line}
                            fill="none"
                            stroke={color}
                            strokeWidth={2}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                        />
                        {focus ? (
                            <>
                                <Line
                                    x1={focus[0]}
                                    x2={focus[0]}
                                    y1={0}
                                    y2={height}
                                    stroke={palette.border}
                                />
                                <Circle
                                    cx={focus[0]}
                                    cy={focus[1]}
                                    r={5}
                                    fill={color}
                                    stroke={palette.surface}
                                    strokeWidth={2}
                                />
                            </>
                        ) : (
                            <Circle
                                cx={width - 4}
                                cy={path.lastY}
                                r={4}
                                fill={stale ? palette.surface : color}
                                stroke={color}
                                strokeWidth={stale ? 2 : 0}
                            />
                        )}
                    </Svg>
                )}
                {path && baselineLabel && !focus && (
                    <Text
                        onLayout={(event) => {
                            const { width: w, height: h } = event.nativeEvent.layout;
                            setLabelSize((size) =>
                                size?.width === w && size.height === h
                                    ? size
                                    : { width: w, height: h }
                            );
                        }}
                        style={[
                            type('caption'),
                            styles.baseline,
                            labelBox ?? styles.measuring,
                            { color: palette.textWeak, backgroundColor: palette.background }
                        ]}
                    >
                        {baselineLabel}
                    </Text>
                )}
                {path && axis && (
                    <>
                        <Text
                            onLayout={(event) => setAxisWidth(event.nativeEvent.layout.width)}
                            style={[axisText, styles.high, { right: edgeInset }]}
                        >
                            {axis.high}
                        </Text>
                        <Text style={[axisText, styles.low, { right: edgeInset }]}>{axis.low}</Text>
                    </>
                )}
                {focus && focusPoint && (
                    <View
                        pointerEvents="none"
                        style={[
                            styles.label,
                            {
                                left: Math.min(
                                    Math.max(focus[0] - LABEL_WIDTH / 2, 0),
                                    width - LABEL_WIDTH - edgeInset - axisWidth - AXIS_GAP
                                ),
                                backgroundColor: palette.surfaceRaised,
                                borderColor: palette.border
                            }
                        ]}
                    >
                        <Text style={[type('bodyStrong'), numeric, { color: palette.text }]}>
                            {formatPrice(focusPoint.p)}
                        </Text>
                        <Text style={[type('caption'), { color: palette.textWeak }]}>
                            {new Intl.DateTimeFormat(dateLocale(locale), TIME[period]).format(
                                focusPoint.t
                            )}
                        </Text>
                    </View>
                )}
            </View>
            {axis && (
                <View style={[styles.times, { paddingHorizontal: edgeInset }]}>
                    <Text style={axisText}>{axis.start}</Text>
                    {axis.end && <Text style={axisText}>{axis.end}</Text>}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    chart: { direction: 'ltr' },
    high: { position: 'absolute', top: 2 },
    low: { position: 'absolute', bottom: 2 },
    times: {
        direction: 'ltr',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 4
    },
    baseline: {
        position: 'absolute',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: radii.sm,
        overflow: 'hidden'
    },
    measuring: { opacity: 0 },
    label: {
        position: 'absolute',
        top: 0,
        width: LABEL_WIDTH,
        alignItems: 'center',
        paddingVertical: 6,
        borderRadius: radii.md,
        borderWidth: StyleSheet.hairlineWidth
    }
});
