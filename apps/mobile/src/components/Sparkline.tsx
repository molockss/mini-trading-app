import type { ThemeColors } from '@trading/tokens';
import Svg, { Path } from 'react-native-svg';
import { chartPath } from '@/lib/chartPath';

interface SparklineProps {
    points: readonly number[];
    palette: ThemeColors;
    width: number;
    height: number;
}

export function Sparkline({ points, palette, width, height }: SparklineProps) {
    const path = chartPath(points, width, height, 2);
    if (!path) return null;
    const first = points[0]!;
    const last = points.at(-1)!;
    const color =
        last > first ? palette.positive : last < first ? palette.negative : palette.textWeak;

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
