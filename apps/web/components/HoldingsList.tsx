'use client';

import type { Holding, StockSummary } from '@trading/core';
import { MICRO_SHARES, formatPrice, formatQuantity, positionOf } from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import { useMarketSession } from '@/lib/useMarketSession';
import { cn } from '@/lib/cn';
import { stockHref } from '@/lib/listPreset';
import { useStale } from '@/lib/useStaleNotice';
import Link from 'next/link';
import { ChangePill } from './ChangePill';
import { LinkPending } from './LinkPending';
import { Sparkline } from './Sparkline';

function HoldingRow({ holding, stock }: { holding: Holding; stock: StockSummary }) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const position = positionOf(holding, quote?.price ?? stock.price, stock.previousClose);
    const t = useTranslate();
    const stale = useStale();

    return (
        <li className="relative flex h-16 items-center gap-3 border-b border-border px-4 last:border-b-0 hover:bg-surface-sunken">
            <div className="min-w-0 flex-1">
                <Link
                    href={stockHref(stock.symbol)}
                    title={stock.name}
                    dir="ltr"
                    className="block truncate text-[16px] leading-6 outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring rtl:text-right"
                >
                    {stock.name}
                    <LinkPending />
                </Link>
                <span className="block truncate text-[12px] leading-4 text-text-weak tabular-nums">
                    {t(holding.quantity === MICRO_SHARES ? 'holdings.share' : 'holdings.shares', {
                        count: formatQuantity(holding.quantity)
                    })}
                    <span className="max-[359px]:hidden">
                        {' · '}
                        <span dir="ltr">{formatPrice(quote?.price ?? stock.price)}</span>
                    </span>
                </span>
            </div>
            <Sparkline
                points={stock.sparkline}
                direction={position.today.direction}
                stale={stale}
                className="w-14 max-[359px]:hidden lg:max-xl:hidden"
            />
            <div className="flex min-w-28 flex-col items-end">
                <span
                    dir="ltr"
                    className={cn('text-[16px] leading-6 font-semibold tabular-nums', {
                        'text-stale': stale
                    })}
                >
                    {formatPrice(position.value)}
                </span>
                <ChangePill change={position.today} showAmount />
            </div>
        </li>
    );
}

export function HoldingsList({
    stocks,
    holdings
}: {
    stocks: StockSummary[];
    holdings: Holding[];
}) {
    const t = useTranslate();
    const closed = useMarketSession()?.status === 'closed';
    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    const rows = holdings.flatMap((holding) => {
        const stock = bySymbol.get(holding.symbol);
        return stock ? [{ holding, stock }] : [];
    });

    return (
        <section aria-labelledby="holdings-title" className="min-w-0">
            <div className="mb-3 flex items-baseline gap-3">
                <h2
                    id="holdings-title"
                    className="font-display text-[20px] leading-7 font-semibold lg:text-[18px]"
                >
                    {t('holdings.heading')}
                </h2>
                <span className="flex-1 text-[13px] leading-5 text-text-weak tabular-nums">
                    {t('holdings.companies', { count: rows.length })}
                </span>
                <span className="text-[13px] leading-5 text-text-weak sm:pe-4">
                    {t(closed ? 'holdings.lastSessionColumn' : 'holdings.todayColumn')}
                </span>
            </div>
            <ul className="-mx-4 border-y border-border bg-surface sm:mx-0 sm:rounded-lg sm:border">
                {rows.map(({ holding, stock }) => (
                    <HoldingRow key={stock.symbol} holding={holding} stock={stock} />
                ))}
            </ul>
        </section>
    );
}
