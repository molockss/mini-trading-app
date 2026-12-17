import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MarketStatus } from '@/components/MarketStatus';
import { StockListSkeleton } from '@/components/Skeleton';
import { StockList } from '@/components/StockList';
import { serverApi } from '@/lib/serverApi';

export const metadata: Metadata = { title: 'Markets' };

export default async function MarketsPage() {
    const stocks = await serverApi.stocks();

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-[24px] leading-8 font-semibold">Markets</h1>
                <MarketStatus />
            </div>
            <Suspense fallback={<StockListSkeleton />}>
                <StockList stocks={stocks} />
            </Suspense>
        </>
    );
}
