'use client';

import type { StockSummary } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import {
    useLivePrice,
    useMarketOverview,
    useStocksBySymbol,
    useTranslate
} from '@trading/core/react';
import Link from 'next/link';
import { listHref, stockHref } from '@/lib/listPreset';
import { useInitialWatchlist } from '@/lib/useInitialWatchlist';
import { useMarketSession } from '@/lib/useMarketSession';
import { useStale } from '@/lib/useStaleNotice';
import { ChangePill } from '../ChangePill';
import { DiscoverSection } from '../discover/DiscoverSection';
import { LinkPending } from '../LinkPending';
import { PriceText } from '../PriceText';
import { StockListSkeleton } from '../Skeleton';
import { Sparkline } from '../Sparkline';
import { StarButton } from '../StarButton';

const PREVIEW_ROWS = 5;
const RAIL_CARD = 'rounded-lg border border-border bg-surface';

function WatchRow({ stock }: { stock: StockSummary }) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);
    const t = useTranslate();
    const stale = useStale();

    return (
        <li className="relative flex h-16 items-center gap-3 border-b border-border ps-4 pe-1 last:border-b-0 hover:bg-surface-sunken">
            <div className="min-w-0 flex-1">
                <Link
                    href={stockHref(stock.symbol)}
                    title={stock.name}
                    aria-label={t('list.rowLabel', {
                        name: stock.name,
                        symbol: stock.symbol,
                        price: formatPrice(price),
                        change: describeChange(change, t)
                    })}
                    dir="ltr"
                    className="block truncate text-[16px] leading-6 outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring rtl:text-right"
                >
                    {stock.name}
                    <LinkPending />
                </Link>
                <span className="block text-[12px] leading-4 text-text-weak">{stock.symbol}</span>
            </div>
            <Sparkline
                points={stock.sparkline}
                direction={change.direction}
                stale={stale}
                className="w-12 max-xl:hidden"
            />
            <div className="flex flex-col items-end">
                <PriceText price={price} className="text-[16px] leading-6 font-semibold" />
                <ChangePill change={change} />
            </div>
            <StarButton symbol={stock.symbol} name={stock.name} />
        </li>
    );
}

function WatchRows({ stocks, label }: { stocks: readonly StockSummary[]; label: string }) {
    return (
        <ul aria-label={label} className={RAIL_CARD}>
            {stocks.map((stock) => (
                <WatchRow key={stock.symbol} stock={stock} />
            ))}
        </ul>
    );
}

export function HomeWatchlist({ expectedSize }: { expectedSize: number }) {
    const t = useTranslate();
    const initial = useInitialWatchlist();
    const preview = useStocksBySymbol(initial?.slice(0, PREVIEW_ROWS) ?? [], initial !== undefined);
    const suggested = useMarketOverview().data?.mostActive.slice(0, PREVIEW_ROWS) ?? [];
    const closed = useMarketSession()?.status === 'closed';
    const size = initial?.length ?? expectedSize;
    const title = t('nav.watchlist');
    const suggestedTitle = t(closed ? 'discover.suggestedClosed' : 'discover.suggested');

    return (
        <DiscoverSection title={title} href={listHref({ watching: true })}>
            {size === 0 && (
                <>
                    <p className="mb-3 text-[14px] leading-5 text-text-weak">
                        {t('watchlist.emptyBody')}
                    </p>
                    {suggested.length > 0 && (
                        <>
                            <h3 className="mb-2 text-[13px] leading-5 font-medium text-text-weak">
                                {suggestedTitle}
                            </h3>
                            <WatchRows stocks={suggested} label={suggestedTitle} />
                        </>
                    )}
                </>
            )}
            {size > 0 && preview.waiting && (
                <div className={RAIL_CARD}>
                    <StockListSkeleton rows={Math.min(size, PREVIEW_ROWS)} />
                </div>
            )}
            {size > 0 && !preview.waiting && <WatchRows stocks={preview.stocks} label={title} />}
        </DiscoverSection>
    );
}
