'use client';

import { useTranslate } from '@trading/core/react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/cn';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorState } from './ErrorState';
import type { PriceChartProps } from './PriceChart';
import { Skeleton } from './Skeleton';

const DEFAULT_HEIGHT = 'h-60 lg:h-80';

const PriceChart = dynamic(() => import('./PriceChart').then((chart) => chart.PriceChart), {
    ssr: false,
    loading: () => <Skeleton className="size-full rounded-md" />
});

export function LazyPriceChart({
    className = DEFAULT_HEIGHT,
    ...chart
}: PriceChartProps & { className?: string }) {
    const t = useTranslate();

    return (
        <div className={cn('w-full', className)}>
            <ErrorBoundary
                fallback={(retry) => (
                    <ErrorState
                        message={t('detail.chartFailed')}
                        onRetry={retry}
                        className="size-full py-0"
                    />
                )}
            >
                <PriceChart {...chart} />
            </ErrorBoundary>
        </div>
    );
}
