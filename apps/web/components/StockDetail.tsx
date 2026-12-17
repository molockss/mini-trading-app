'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Holding, Period, StockDetail as Stock } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import { historyQuery, useLivePrice, useMarketClient, useTranslate } from '@trading/core/react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/cn';
import { DEFAULT_PERIOD, parsePeriod } from '@/lib/periods';
import { ChangePill } from './ChangePill';
import { ErrorState } from './ErrorState';
import { LogoTile } from './LogoTile';
import { MarketStatus } from './MarketStatus';
import { PeriodSelector } from './PeriodSelector';
import { PositionCard } from './PositionCard';
import { PriceChart } from './PriceChart';
import { PriceText } from './PriceText';
import { RangeBar } from './RangeBar';
import { ChartSkeleton } from './Skeleton';
import { StarButton } from './StarButton';
import { StatsGrid } from './StatsGrid';

export function StockDetail({ stock, holding }: { stock: Stock; holding?: Holding }) {
    const params = useSearchParams();
    const period = parsePeriod(params.get('period'));
    const { api } = useMarketClient();
    const history = useQuery({
        ...historyQuery(api, stock.symbol, period),
        placeholderData: keepPreviousData
    });
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;

    const shownPeriod = history.data?.period ?? DEFAULT_PERIOD;
    const base = history.data?.points[0]?.p ?? stock.previousClose;
    const change = priceChange(price, base);
    const t = useTranslate();
    const periodLabel = t(`period.${shownPeriod}.change`);

    const setPeriod = (next: Period) => {
        const updated = new URLSearchParams(params);
        if (next === DEFAULT_PERIOD) updated.delete('period');
        else updated.set('period', next);
        const search = updated.toString();
        window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
    };

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section className="-mx-4 min-w-0 border-y border-border bg-surface px-4 py-5 sm:mx-0 sm:rounded-lg sm:border sm:px-6">
                <div className="flex items-center gap-3">
                    <LogoTile symbol={stock.symbol} className="size-12 text-[14px]" />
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
                    <StarButton symbol={stock.symbol} name={stock.name} className="-me-2" />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <PriceText
                        price={price}
                        className="text-[30px] leading-9 font-semibold lg:text-[36px] lg:leading-10"
                    />
                    <ChangePill change={change} tinted showAmount suffix={periodLabel} />
                </div>
                <div className="mt-3">
                    <MarketStatus />
                </div>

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
                            aria-busy={history.isPlaceholderData}
                            className={cn('transition-opacity duration-150', {
                                'opacity-50': history.isPlaceholderData
                            })}
                        >
                            <PriceChart
                                points={history.data.points}
                                period={history.data.period}
                                direction={change.direction}
                                live={quote}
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
                        label={t('detail.dayRange')}
                        low={stock.stats.dayLow}
                        high={stock.stats.dayHigh}
                        current={price}
                    />
                    <RangeBar
                        label={t('detail.yearRange')}
                        low={stock.stats.yearLow}
                        high={stock.stats.yearHigh}
                        current={price}
                    />
                    <StatsGrid stats={stock.stats} previousClose={stock.previousClose} />
                </section>
                <section className="rounded-lg border border-border bg-surface px-4 py-4 sm:px-6">
                    <h2 className="text-[14px] leading-5 font-medium">{t('detail.about')}</h2>
                    <p dir="ltr" className="mt-1 text-text-weak rtl:text-right">
                        {stock.about}
                    </p>
                </section>
            </aside>
        </div>
    );
}
