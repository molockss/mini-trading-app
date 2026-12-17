import type { Direction } from '@trading/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { chartPath } from '@/lib/chartPath';
import { useTheme } from '@/lib/theme';

interface LineChartProps {
    values: readonly number[];
    direction: Direction;
    showBaseline: boolean;
    label: string;
}

const HEIGHT = 220;

export function LineChart({ values, direction, showBaseline, label }: LineChartProps) {
    const palette = useTheme();
    const [width, setWidth] = useState(0);
    const path = chartPath(values, width, HEIGHT, 12);
    const color = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
        direction
    ];

    return (
        <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={label}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            style={styles.chart}
        >
            {path && (
                <Svg width={width} height={HEIGHT}>
                    <Defs>
                        <LinearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                            <Stop offset="0" stopColor={color} stopOpacity={0.2} />
                            <Stop offset="1" stopColor={color} stopOpacity={0} />
                        </LinearGradient>
                    </Defs>
                    <Path d={path.area} fill="url(#chartFill)" />
                    {showBaseline && (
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
                    <Circle cx={width - 4} cy={path.lastY} r={4} fill={color} />
                </Svg>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    chart: { height: HEIGHT }
});
