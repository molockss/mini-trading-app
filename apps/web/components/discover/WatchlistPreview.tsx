'use client';

import { useStocksBySymbol, useTranslate } from '@trading/core/react';
import { listHref } from '@/lib/listPreset';
import { useInitialWatchlist } from '@/lib/useInitialWatchlist';
import { StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD } from '../StockRow';
import { StockRowList } from '../StockRowList';
import { DiscoverSection } from './DiscoverSection';
import { SuggestedStocks } from './SuggestedStocks';

const PREVIEW_ROWS = 5;

const NARROW_DESKTOP_ROWS =
    'lg:max-xl:[&>li]:grid-cols-[minmax(0,1fr)_auto_auto_44px] lg:max-xl:[&>li>svg]:hidden';

export function WatchlistPreview({
    expectedSize,
    className
}: {
    expectedSize: number;
    className?: string;
}) {
    const t = useTranslate();
    const initial = useInitialWatchlist();
    const preview = useStocksBySymbol(initial?.slice(0, PREVIEW_ROWS) ?? [], initial !== undefined);
    const size = initial?.length ?? expectedSize;
    const title = t('nav.watchlist');

    return (
        <DiscoverSection title={title} href={listHref({ watching: true })} className={className}>
            {size === 0 && (
                <>
                    <p className="mb-3 text-text-weak">{t('watchlist.emptyBody')}</p>
                    <SuggestedStocks listClassName={NARROW_DESKTOP_ROWS} />
                </>
            )}
            {size > 0 && preview.waiting && (
                <div className={STOCK_LIST_CARD}>
                    <StockListSkeleton rows={Math.min(size, PREVIEW_ROWS)} />
                </div>
            )}
            {size > 0 && !preview.waiting && (
                <StockRowList
                    stocks={preview.stocks}
                    label={title}
                    className={NARROW_DESKTOP_ROWS}
                />
            )}
        </DiscoverSection>
    );
}
