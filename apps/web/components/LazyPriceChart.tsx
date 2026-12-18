'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { loadPriceChart } from '@/lib/loadPriceChart';
import { useLoaded } from '@/lib/useLoaded';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorState } from './ErrorState';
import type { PriceChartProps } from './PriceChart';
import { Skeleton } from './Skeleton';

const DEFAULT_HEIGHT = 'h-60 lg:h-80';

export function LazyPriceChart({
    className = DEFAULT_HEIGHT,
    ...chart
}: PriceChartProps & { className?: string }) {
    const t = useTranslate();
    const { loaded, retry: reload } = useLoaded(loadPriceChart);
    const failure = (retry: () => void) => (
        <ErrorState message={t('detail.chartFailed')} onRetry={retry} className="size-full py-0" />
    );

    return (
        <div className={cn('w-full', className)}>
            {loaded.status === 'loading' && <Skeleton className="size-full rounded-md" />}
            {loaded.status === 'failed' && failure(reload)}
            {loaded.status === 'ready' && (
                <ErrorBoundary fallback={failure}>
                    <loaded.value {...chart} />
                </ErrorBoundary>
            )}
        </div>
    );
}
