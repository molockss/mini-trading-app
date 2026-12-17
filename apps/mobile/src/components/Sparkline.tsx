import type { ThemeColors } from '@trading/tokens';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { chartPath } from '@/lib/chartPath';

interface SparklineProps {
    points: readonly number[];
    palette: ThemeColors;
    width: number;
    height: number;
    area?: boolean;
}

export function Sparkline({ points, palette, width, height, area }: SparklineProps) {
    const path = chartPath(points, width, height, 2);
    if (!path) return null;
    const first = points[0]!;
    const last = points.at(-1)!;
    const color =
        last > first ? palette.positive : last < first ? palette.negative : palette.textWeak;

    return (
        <Svg width={width} height={height}>
            {area && (
                <>
                    <Defs>
                        <LinearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                            <Stop offset="0" stopColor={color} stopOpacity={0.28} />
                            <Stop offset="1" stopColor={color} stopOpacity={0} />
                        </LinearGradient>
                    </Defs>
                    <Path d={path.area} fill="url(#fill)" />
                </>
            )}
            <Path
                d={path.line}
                fill="none"
                stroke={color}
                strokeWidth={area ? 2 : 1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </Svg>
    );
}
