import { useId } from 'react';
import { cn } from '@/lib/cn';

interface SparklineProps {
    points: readonly number[];
    width?: number;
    height?: number;
    area?: boolean;
    className?: string;
}

const PADDING = 2;

export function Sparkline({ points, width = 64, height = 24, area, className }: SparklineProps) {
    const gradient = useId();
    const first = points[0];
    const last = points.at(-1);
    if (first === undefined || last === undefined || points.length < 2) return null;

    const low = Math.min(...points);
    const range = Math.max(...points) - low || 1;
    const x = (index: number) => (index / (points.length - 1)) * width;
    const y = (value: number) =>
        height - PADDING - ((value - low) / range) * (height - PADDING * 2);
    const line = points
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
                    'text-positive': last > first,
                    'text-negative': last < first,
                    'text-text-weak': last === first
                },
                className
            )}
        >
            {area && (
                <>
                    <defs>
                        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
                            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <polygon
                        points={`0,${height} ${line} ${width},${height}`}
                        fill={`url(#${gradient})`}
                    />
                </>
            )}
            {!area && (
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
                strokeWidth={area ? 2 : 1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}
