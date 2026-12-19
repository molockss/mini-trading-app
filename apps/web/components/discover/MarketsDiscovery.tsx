'use client';

import { useMarketOverview, useTranslate } from '@trading/core/react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { ErrorState } from '../ErrorState';
import { StockSearch } from '../search/StockSearch';
import { StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD } from '../StockRow';
import { AllStocksLink } from './AllStocksLink';
import { SectorChips } from './SectorChips';
import { TopMovers } from './TopMovers';
import { WatchlistPreview } from './WatchlistPreview';

const WAITING_ROWS = 5;

const sectorRows = (sectors: number) =>
    ({ '--sector-rows': Math.ceil((sectors + 1) / 2) }) as CSSProperties;

export function MarketsDiscovery({ watchlistSize = 0 }: { watchlistSize?: number }) {
    const t = useTranslate();
    const overview = useMarketOverview();

    return (
        <>
            <StockSearch className="mb-4 lg:hidden" />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col gap-6 lg:contents">
                    <WatchlistPreview
                        expectedSize={watchlistSize}
                        className="lg:col-start-1 lg:row-start-2"
                    />
                    {overview.data && (
                        <TopMovers {...overview.data} className="lg:col-span-2 lg:row-start-1" />
                    )}
                    {overview.isPending && (
                        <div className={cn(STOCK_LIST_CARD, 'lg:col-span-2 lg:row-start-1')}>
                            <StockListSkeleton rows={WAITING_ROWS} />
                        </div>
                    )}
                    {overview.isError && !overview.data && (
                        <div className={cn(STOCK_LIST_CARD, 'lg:col-span-2 lg:row-start-1')}>
                            <ErrorState
                                message={t('error.prices')}
                                onRetry={() => void overview.refetch()}
                                retrying={overview.isFetching}
                            />
                        </div>
                    )}
                </div>
                {overview.data && (
                    <div
                        style={sectorRows(overview.data.sectors.length)}
                        className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2 lg:grid lg:grid-cols-2 lg:grid-rows-[max-content_repeat(var(--sector-rows),auto)] lg:gap-2"
                    >
                        <SectorChips sectors={overview.data.sectors} />
                        <AllStocksLink
                            total={overview.data.total}
                            className="lg:col-start-2 lg:row-start-[-2]"
                        />
                    </div>
                )}
            </div>
        </>
    );
}
