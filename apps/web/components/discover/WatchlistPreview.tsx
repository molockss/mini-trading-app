'use client';

import { useTranslate } from '@trading/core/react';
import { listHref } from '@/lib/listPreset';
import { useWatchedStocks } from '@/lib/useWatchedStocks';
import { useWatchlistStartedEmpty } from '@/lib/useWatchlistStartedEmpty';
import { StockRowList } from '../StockRowList';
import { DiscoverSection } from './DiscoverSection';
import { SuggestedStocks } from './SuggestedStocks';

const PREVIEW_ROWS = 5;

export function WatchlistPreview() {
    const t = useTranslate();
    const { stocks } = useWatchedStocks();
    const startedEmpty = useWatchlistStartedEmpty();
    const title = t('nav.watchlist');

    if (!startedEmpty && stocks.length === 0) return null;

    return (
        <DiscoverSection title={title} href={listHref({ watching: true })}>
            {startedEmpty ? (
                <>
                    <p className="mb-3 text-text-weak">{t('watchlist.emptyBody')}</p>
                    <SuggestedStocks />
                </>
            ) : (
                <StockRowList stocks={stocks.slice(0, PREVIEW_ROWS)} label={title} />
            )}
        </DiscoverSection>
    );
}
