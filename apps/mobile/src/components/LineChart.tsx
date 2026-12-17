import type { Direction, Period, PricePoint } from '@trading/core';
import { formatPrice } from '@trading/core';
import { radii } from '@trading/tokens';
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { chartPath, nearestIndex } from '@/lib/chartPath';
import { tabular, type, useTheme } from '@/lib/theme';

interface LineChartProps {
    points: readonly PricePoint[];
    period: Period;
    direction: Direction;
    label: string;
}

const HEIGHT = 220;
const LABEL_WIDTH = 150;

const TIME: Record<Period, Intl.DateTimeFormatOptions> = {
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', hour: 'numeric', minute: '2-digit' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { day: 'numeric', month: 'short', year: 'numeric' },
    ALL: { month: 'short', year: 'numeric' }
};

export function LineChart({ points, period, direction, label }: LineChartProps) {
    const palette = useTheme();
    const [width, setWidth] = useState(0);
    const [active, setActive] = useState<number | null>(null);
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
        HEIGHT,
        12
    );
    const color = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
        direction
    ];
    const index = active === null ? null : Math.min(active, points.length - 1);
    const focus = index === null ? undefined : path?.coords[index];
    const focusPoint = index === null ? undefined : points[index];

    return (
        <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={label}
            accessibilityHint="Drag sideways to read earlier prices"
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            style={styles.chart}
            {...scrub.panHandlers}
        >
            {path && (
                <Svg width={width} height={HEIGHT} pointerEvents="none">
                    <Defs>
                        <LinearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                            <Stop offset="0" stopColor={color} stopOpacity={0.2} />
                            <Stop offset="1" stopColor={color} stopOpacity={0} />
                        </LinearGradient>
                    </Defs>
                    <Path d={path.area} fill="url(#chartFill)" />
                    {period === '1D' && (
                        <Line
                            x1={0}
                            x2={width}
                            y1={path.firstY}
                            y2={path.firstY}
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
                                y2={HEIGHT}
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
                        <Circle cx={width - 4} cy={path.lastY} r={4} fill={color} />
                    )}
                </Svg>
            )}
            {focus && focusPoint && (
                <View
                    pointerEvents="none"
                    style={[
                        styles.label,
                        {
                            left: Math.min(
                                Math.max(focus[0] - LABEL_WIDTH / 2, 0),
                                width - LABEL_WIDTH
                            ),
                            backgroundColor: palette.surfaceRaised,
                            borderColor: palette.border
                        }
                    ]}
                >
                    <Text style={[type('bodyStrong'), tabular, { color: palette.text }]}>
                        {formatPrice(focusPoint.p)}
                    </Text>
                    <Text style={[type('caption'), { color: palette.textWeak }]}>
                        {new Intl.DateTimeFormat('en-US', TIME[period]).format(focusPoint.t)}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    chart: { height: HEIGHT },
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
