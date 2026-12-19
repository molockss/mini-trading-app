'use client';

import type { Period, PortfolioSeries } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { ErrorState } from '../ErrorState';
import { PeriodSelector } from '../PeriodSelector';
import { useStale } from '@/lib/useStaleNotice';
import { LazyPriceChart } from '../LazyPriceChart';
import { Skeleton } from '../Skeleton';

const CHART_HEIGHT = 'h-40 lg:h-auto lg:min-h-[max(22rem,calc(100dvh-29rem))] lg:flex-1';

interface PortfolioChartProps {
    series: PortfolioSeries | undefined;
    period: Period;
    onPeriodChange: (period: Period) => void;
    switching: boolean;
    failed: boolean;
    onRetry: () => void;
}

export function PortfolioChart({
    series,
    period,
    onPeriodChange,
    switching,
    failed,
    onRetry
}: PortfolioChartProps) {
    const t = useTranslate();
    const stale = useStale();

    return (
        <div className="lg:flex lg:max-h-[38rem] lg:flex-1 lg:flex-col">
            {series && (
                <div
                    aria-busy={switching}
                    className={cn(
                        'transition-opacity duration-150 lg:flex lg:min-h-[max(22rem,calc(100dvh-29rem))] lg:flex-1 lg:flex-col',
                        { 'opacity-50': switching }
                    )}
                >
                    <LazyPriceChart
                        compact
                        stale={stale}
                        points={series.points}
                        period={series.period}
                        direction={series.change.direction}
                        baseline={series.base}
                        baselineLabel={t('portfolio.previousClose')}
                        label={t('portfolio.chartLabel', {
                            period: t(`period.${series.period}.change`)
                        })}
                        className="h-40 lg:h-auto lg:flex-1"
                    />
                </div>
            )}
            {!series && failed && (
                <ErrorState
                    message={t('portfolio.chartFailed')}
                    onRetry={onRetry}
                    className={cn(CHART_HEIGHT, 'py-0')}
                />
            )}
            {!series && !failed && <Skeleton className={cn(CHART_HEIGHT, 'w-full rounded-md')} />}
            <PeriodSelector value={period} onChange={onPeriodChange} className="mt-3" />
        </div>
    );
}
