import type { PriceChange } from '@trading/core';
import { cn } from '@/lib/cn';

interface SparklineProps {
    points: readonly number[];
    direction: PriceChange['direction'];
    stale?: boolean;
    width?: number;
    height?: number;
    className?: string;
}

const PADDING = 2;

export function Sparkline({
    points,
    direction,
    stale = false,
    width = 64,
    height = 24,
    className
}: SparklineProps) {
    const first = points[0];
    const drawn = points.length === 1 && first !== undefined ? [first, first] : points;

    const low = Math.min(...drawn);
    const range = Math.max(...drawn) - low || 1;
    const x = (index: number) => (index / Math.max(drawn.length - 1, 1)) * width;
    const y = (value: number) =>
        height - PADDING - ((value - low) / range) * (height - PADDING * 2);
    const line = drawn
        .map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`)
        .join(' ');

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            preserveAspectRatio="none"
            aria-hidden="true"
            className={cn(
                {
                    'text-stale': stale,
                    'text-positive': !stale && direction === 'up',
                    'text-negative': !stale && direction === 'down',
                    'text-text-weak': !stale && direction === 'flat'
                },
                className
            )}
        >
            {first !== undefined && (
                <line
                    x1="0"
                    x2={width}
                    y1={y(first)}
                    y2={y(first)}
                    className="stroke-border"
                    strokeDasharray="2 3"
                />
            )}
            <polyline
                points={line}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}
