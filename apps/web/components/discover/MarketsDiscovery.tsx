'use client';

import { useMarketOverview, useTranslate } from '@trading/core/react';
import { ErrorState } from '../ErrorState';
import { StockSearch } from '../search/StockSearch';
import { StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD } from '../StockRow';
import { AllStocksLink } from './AllStocksLink';
import { SectorChips } from './SectorChips';
import { TopMovers } from './TopMovers';
import { WatchlistPreview } from './WatchlistPreview';

const WAITING_ROWS = 5;

export function MarketsDiscovery({ watchlistSize = 0 }: { watchlistSize?: number }) {
    const t = useTranslate();
    const overview = useMarketOverview();

    return (
        <>
            <StockSearch className="mb-4 lg:max-w-xl" />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-8">
                <div className="flex min-w-0 flex-col gap-6">
                    <WatchlistPreview expectedSize={watchlistSize} />
                    {overview.data && <TopMovers {...overview.data} />}
                    {overview.isPending && (
                        <div className={STOCK_LIST_CARD}>
                            <StockListSkeleton rows={WAITING_ROWS} />
                        </div>
                    )}
                    {overview.isError && !overview.data && (
                        <div className={STOCK_LIST_CARD}>
                            <ErrorState
                                message={t('error.prices')}
                                onRetry={() => void overview.refetch()}
                                retrying={overview.isFetching}
                            />
                        </div>
                    )}
                </div>
                {overview.data && (
                    <div className="flex min-w-0 flex-col gap-6">
                        <SectorChips sectors={overview.data.sectors} />
                        <AllStocksLink total={overview.data.total} />
                    </div>
                )}
            </div>
        </>
    );
}
