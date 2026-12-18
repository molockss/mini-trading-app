import type { PriceChange } from '@trading/core';
import type { ThemeColors } from '@trading/tokens';
import Svg, { Path } from 'react-native-svg';
import { chartPath } from '@/lib/chartPath';

interface SparklineProps {
    points: readonly number[];
    direction: PriceChange['direction'];
    palette: ThemeColors;
    width: number;
    height: number;
}

export function Sparkline({ points, direction, palette, width, height }: SparklineProps) {
    const path = chartPath(points, width, height, 2);
    if (!path) return null;
    const color = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
        direction
    ];

    return (
        <Svg width={width} height={height}>
            <Path
                d={path.line}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </Svg>
    );
}
