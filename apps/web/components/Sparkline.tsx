import { cn } from '@/lib/cn';

const WIDTH = 64;
const HEIGHT = 24;
const PADDING = 2;

export function Sparkline({
    points,
    className
}: {
    points: readonly number[];
    className?: string;
}) {
    const first = points[0];
    const last = points.at(-1);
    if (first === undefined || last === undefined || points.length < 2) return null;

    const low = Math.min(...points);
    const range = Math.max(...points) - low || 1;
    const x = (index: number) => (index / (points.length - 1)) * WIDTH;
    const y = (value: number) =>
        HEIGHT - PADDING - ((value - low) / range) * (HEIGHT - PADDING * 2);
    const path = points
        .map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`)
        .join(' ');

    return (
        <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            width={WIDTH}
            height={HEIGHT}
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
            <line
                x1="0"
                x2={WIDTH}
                y1={y(first)}
                y2={y(first)}
                className="stroke-border"
                strokeDasharray="2 3"
            />
            <polyline
                points={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </svg>
    );
}
