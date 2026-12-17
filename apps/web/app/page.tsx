import { Suspense } from 'react';
import { MarketStatus } from '@/components/PageHeader';
import { StockListSkeleton } from '@/components/Skeleton';
import { StockList } from '@/components/StockList';
import { serverApi } from '@/lib/serverApi';

export default async function MarketsPage() {
    const stocks = await serverApi.stocks();

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-[30px] leading-9 font-semibold">Markets</h1>
                <MarketStatus />
            </div>
            <Suspense fallback={<StockListSkeleton />}>
                <StockList stocks={stocks} />
            </Suspense>
        </>
    );
}
