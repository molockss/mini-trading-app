'use client';

import type { StockSummary } from '@trading/core';
import { priceChange } from '@trading/core';
import { useLivePrice, useMarketBreadth } from '@trading/core/react';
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
                    <span className="block truncate text-[12px] leading-4 text-text-weak">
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

export function MarketHero({ stocks }: { stocks: StockSummary[] }) {
    const { rising, falling } = useMarketBreadth(stocks);
    const total = stocks.length;
    const mood =
        rising > falling
            ? 'Most of the market is rising'
            : rising < falling
              ? 'Most of the market is falling'
              : 'The market is evenly split';

    return (
        <section
            aria-label="Market overview"
            className="on-brand mb-6 rounded-xl bg-background p-5 sm:p-6 lg:p-8"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-[14px] leading-5 font-medium text-primary">Today</p>
                    <h1 className="mt-1 font-display text-[28px] leading-9 font-semibold text-balance sm:text-[34px] sm:leading-10">
                        {mood}
                    </h1>
                </div>
                <MarketStatus />
            </div>

            <div className="mt-5 max-w-md">
                <div
                    role="img"
                    aria-label={`${rising} of ${total} stocks rising, ${falling} falling`}
                    className="flex h-2 gap-1"
                >
                    <span
                        style={{ flexGrow: rising }}
                        className="rounded-full bg-positive transition-[flex-grow] duration-500"
                    />
                    <span
                        style={{ flexGrow: total - rising - falling }}
                        className="rounded-full bg-stale transition-[flex-grow] duration-500"
                    />
                    <span
                        style={{ flexGrow: falling }}
                        className="rounded-full bg-negative transition-[flex-grow] duration-500"
                    />
                </div>
                <div className="mt-2 flex justify-between text-[14px] leading-5 tabular-nums">
                    <span className="text-positive">{rising} rising</span>
                    <span className="text-negative">{falling} falling</span>
                </div>
            </div>

            <h2 className="mt-6 text-[14px] leading-5 font-medium text-text-weak">
                Biggest movers
            </h2>
            <ul className="-mx-5 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {topMovers(stocks).map((stock) => (
                    <MoverCard key={stock.symbol} stock={stock} />
                ))}
            </ul>
        </section>
    );
}
