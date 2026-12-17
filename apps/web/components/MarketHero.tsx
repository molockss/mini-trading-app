'use client';

import type { Holding, StockSummary } from '@trading/core';
import { formatPrice, priceChange } from '@trading/core';
import { useConnectionStatus, useLivePrice, usePortfolio, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import Link from 'next/link';
import { ChangePill } from './ChangePill';
import { MarketStatus } from './MarketStatus';
import { LinkPending } from './LinkPending';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';

const MOVER_COUNT = 4;

function topMovers(stocks: readonly StockSummary[]): StockSummary[] {
    const magnitude = (stock: StockSummary) =>
        Math.abs(priceChange(stock.price, stock.previousClose).basisPoints);
    return [...stocks].sort((a, b) => magnitude(b) - magnitude(a)).slice(0, MOVER_COUNT);
}

function MoverCard({ stock }: { stock: StockSummary }) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);

    return (
        <li className="relative flex w-44 shrink-0 snap-start flex-col gap-3 rounded-lg bg-surface p-4 transition-transform duration-150 hover:-translate-y-0.5 sm:w-auto">
            <div className="flex items-center gap-2.5">
                <LogoTile symbol={stock.symbol} className="size-9" />
                <Link
                    href={`/stocks/${stock.symbol}`}
                    className="min-w-0 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-focus-ring"
                >
                    <span className="block font-display text-[14px] leading-5 font-semibold">
                        {stock.symbol}
                    </span>
                    <span
                        dir="ltr"
                        className="block truncate text-[12px] leading-4 text-text-weak rtl:text-right"
                    >
                        {stock.name}
                    </span>
                    <LinkPending />
                </Link>
            </div>
            <Sparkline points={stock.sparkline} width={144} height={44} area className="w-full" />
            <div className="flex items-end justify-between gap-2">
                <PriceText price={price} className="text-[16px] leading-6 font-semibold" />
                <ChangePill change={change} />
            </div>
        </li>
    );
}

export function MarketHero({ stocks, holdings }: { stocks: StockSummary[]; holdings: Holding[] }) {
    const { value, today, allTime } = usePortfolio(holdings, stocks);
    const stale = useConnectionStatus() === 'reconnecting';
    const t = useTranslate();

    return (
        <section
            aria-labelledby="portfolio-title"
            className="on-brand mb-6 rounded-xl bg-background p-5 sm:p-6 lg:p-8"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1
                        id="portfolio-title"
                        className="text-[14px] leading-5 font-medium text-text-weak"
                    >
                        {t('portfolio.value')}
                    </h1>
                    <p
                        dir="ltr"
                        className={cn(
                            'mt-1 w-fit font-display text-[36px] leading-11 font-semibold tabular-nums sm:text-[44px] sm:leading-13',
                            { 'text-text-weak': stale }
                        )}
                    >
                        {formatPrice(value)}
                    </p>
                    <ChangePill
                        change={today}
                        showAmount
                        suffix={t('portfolio.today')}
                        className="mt-1"
                    />
                </div>
                <MarketStatus />
            </div>

            <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3 border-t border-border pt-4">
                <div>
                    <dt className="text-[12px] leading-4 text-text-weak">
                        {t('portfolio.allTime')}
                    </dt>
                    <dd className="mt-1">
                        <ChangePill change={allTime} showAmount />
                    </dd>
                </div>
                <div>
                    <dt className="text-[12px] leading-4 text-text-weak">
                        {t('portfolio.holdings')}
                    </dt>
                    <dd className="mt-1 text-[14px] leading-5 font-medium tabular-nums">
                        {t('portfolio.count', { count: holdings.length })}
                    </dd>
                </div>
            </dl>

            <h2 className="mt-6 text-[14px] leading-5 font-medium text-text-weak">
                {t('portfolio.movers')}
            </h2>
            <ul className="-mx-5 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {topMovers(stocks).map((stock) => (
                    <MoverCard key={stock.symbol} stock={stock} />
                ))}
            </ul>
        </section>
    );
}
