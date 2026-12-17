'use client';

import { useTranslate } from '@trading/core/react';
import { formatCount } from '@/lib/formatCount';
import { DISCOVER_PATH } from '@/lib/listPreset';
import { useWatchedStocks } from '@/lib/useWatchedStocks';
import { useWatchlistStartedEmpty } from '@/lib/useWatchlistStartedEmpty';
import { SuggestedStocks } from '../discover/SuggestedStocks';
import { EmptyState } from '../EmptyState';
import { StarIcon } from '../icons';
import { ListHeader } from './ListHeader';
import { StockTable } from './StockTable';

const WAITING_ROWS = 3;

export function WatchlistStockList() {
    const t = useTranslate();
    const watched = useWatchedStocks();
    const title = t('nav.watchlist');
    const size = watched.stocks.length;
    const startedEmpty = useWatchlistStartedEmpty();

    return (
        <>
            <ListHeader
                title={title}
                count={size > 0 ? t('list.count', { count: formatCount(size) }) : undefined}
            />
            <StockTable
                label={title}
                source={watched}
                listSize={size}
                skeletonRows={WAITING_ROWS}
                empty={
                    <EmptyState
                        icon={<StarIcon />}
                        title={t('watchlist.emptyTitle')}
                        description={t('watchlist.emptyBody')}
                        actionLabel={t('watchlist.browse')}
                        action={DISCOVER_PATH}
                    />
                }
            />
            {startedEmpty && <SuggestedStocks className="mt-6" />}
        </>
    );
}
