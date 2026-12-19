'use client';

import { useQuery } from '@tanstack/react-query';
import type { Portfolio, StockDetail as Stock } from '@trading/core';
import { DEFAULT_PERIOD, describeChange, formatPrice } from '@trading/core';
import {
    portfolioQuery,
    stockQuery,
    useLocale,
    useMarketClient,
    useStockDetailView,
    useTranslate
} from '@trading/core/react';
import { cn } from '@/lib/cn';
import { usePeriodParam } from '@/lib/usePeriodParam';
import { useMarketSession } from '@/lib/useMarketSession';
import { useStale } from '@/lib/useStaleNotice';
import { ChangePill } from './ChangePill';
import { ErrorState } from './ErrorState';
import { StatusChips } from './StatusChips';
import { PeriodSelector } from './PeriodSelector';
import { PositionCard } from './PositionCard';
import { LazyPriceChart } from './LazyPriceChart';
import { PriceText } from './PriceText';
import { RangeBar } from './RangeBar';
import { ChartSkeleton } from './Skeleton';
import { StaleNote } from './StaleNote';
import { StarButton } from './StarButton';
import { StatsGrid } from './StatsGrid';

interface StockDetailProps {
    initialStock: Stock;
    initialPortfolio?: Portfolio;
}

export function StockDetail({ initialStock, initialPortfolio }: StockDetailProps) {
    const [period, setPeriod] = usePeriodParam();
    const { api } = useMarketClient();
    const stock = useQuery({
        ...stockQuery(api, initialStock.symbol),
        initialData: initialStock
    }).data;
    const portfolio = useQuery({
        ...portfolioQuery(api),
        ...(initialPortfolio ? { initialData: initialPortfolio } : {})
    }).data;
    const holding = portfolio?.holdings.find((held) => held.symbol === stock.symbol);
    const closed = useMarketSession()?.status === 'closed';
    const { price, base, change, shownPeriod, isSwitchingPeriod, live, history } =
        useStockDetailView(stock, period);
    const t = useTranslate();
    const stale = useStale();
    const locale = useLocale();
    const periodLabel = t(`period.${shownPeriod}.change`);
    const changeLabel =
        closed && shownPeriod === DEFAULT_PERIOD ? t('market.atClose') : periodLabel;

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
            <section className="-mx-4 min-w-0 border-y border-border bg-surface px-4 py-5 sm:mx-0 sm:rounded-lg sm:border sm:px-6">
                <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                        <h1
                            dir="ltr"
                            className="truncate font-display text-[20px] leading-7 font-semibold rtl:text-right"
                        >
                            {stock.name}
                        </h1>
                        <p className="text-[12px] leading-4 text-text-weak">
                            {stock.symbol} · {stock.exchange}
                        </p>
                    </div>
                    <StarButton
                        symbol={stock.symbol}
                        name={stock.name}
                        className="-me-2 max-sm:hidden"
                    />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <PriceText
                        price={price}
                        className="text-[30px] leading-9 font-semibold lg:text-[36px] lg:leading-10"
                    />
                    <ChangePill change={change} tinted showAmount suffix={changeLabel} />
                </div>
                <StaleNote className="mt-2" />
                <StatusChips className="relative mt-3" />

                <div className="mt-5">
                    {history.isPending && <ChartSkeleton />}
                    {history.isError && !history.data && (
                        <ErrorState
                            message={t('detail.chartFailed')}
                            onRetry={() => void history.refetch()}
                            retrying={history.isFetching}
                            className="h-60 py-0 lg:h-80"
                        />
                    )}
                    {history.data && (
                        <div
                            aria-busy={isSwitchingPeriod}
                            className={cn('transition-opacity duration-150', {
                                'opacity-50': isSwitchingPeriod
                            })}
                        >
                            <LazyPriceChart
                                points={history.data.points}
                                period={history.data.period}
                                direction={change.direction}
                                stale={stale}
                                baseline={base}
                                live={live}
                                label={t('detail.chartLabel', {
                                    name: stock.name,
                                    period: periodLabel,
                                    price: formatPrice(price),
                                    change: describeChange(change, t)
                                })}
                            />
                        </div>
                    )}
                </div>
                <PeriodSelector value={period} onChange={setPeriod} className="mt-3" />
                <p className="mt-3 text-[12px] leading-4 text-text-weak">
                    {t('detail.chartsBy')}{' '}
                    <a
                        href="https://www.tradingview.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-2"
                    >
                        TradingView
                    </a>
                </p>
            </section>

            <aside className="flex flex-col gap-6">
                {holding && (
                    <PositionCard
                        holding={holding}
                        price={price}
                        previousClose={stock.previousClose}
                    />
                )}
                <section className="rounded-lg border border-border bg-surface px-4 pt-2 pb-1 sm:px-6">
                    <h2 className="sr-only">{t('detail.keyStats')}</h2>
                    <RangeBar
                        term="dayRange"
                        low={stock.stats.dayLow}
                        high={stock.stats.dayHigh}
                        current={price}
                    />
                    <RangeBar
                        term="yearRange"
                        low={stock.stats.yearLow}
                        high={stock.stats.yearHigh}
                        current={price}
                    />
                    <StatsGrid stats={stock.stats} previousClose={stock.previousClose} />
                </section>
                <section className="rounded-lg border border-border bg-surface px-4 py-4 sm:px-6">
                    <h2 className="text-[14px] leading-5 font-medium">{t('detail.about')}</h2>
                    <p className="mt-1 text-text-weak">{stock.about[locale]}</p>
                </section>
            </aside>
        </div>
    );
}
