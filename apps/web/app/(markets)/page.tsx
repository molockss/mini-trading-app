import { Suspense } from 'react';
import { MarketHero } from '@/components/MarketHero';
import { StockListSkeleton } from '@/components/Skeleton';
import { StockList } from '@/components/StockList';
import { serverApi } from '@/lib/serverApi';

export default async function MarketsPage() {
    const stocks = await serverApi.stocks();

    return (
        <>
            <MarketHero stocks={stocks} />
            <h2 className="mb-3 font-display text-[20px] leading-7 font-semibold">All stocks</h2>
            <Suspense fallback={<StockListSkeleton />}>
                <StockList stocks={stocks} />
            </Suspense>
        </>
    );
}
