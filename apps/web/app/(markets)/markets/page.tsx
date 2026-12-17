import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MarketStatus } from '@/components/MarketStatus';
import { StockListSkeleton } from '@/components/Skeleton';
import { StockList } from '@/components/StockList';
import { getTranslator } from '@/lib/locale';
import { serverApi } from '@/lib/serverApi';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslator())('nav.markets') };
}

export default async function MarketsPage() {
    const [stocks, t] = await Promise.all([serverApi.stocks(), getTranslator()]);

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-[24px] leading-8 font-semibold">
                    {t('nav.markets')}
                </h1>
                <MarketStatus />
            </div>
            <Suspense fallback={<StockListSkeleton />}>
                <StockList stocks={stocks} />
            </Suspense>
        </>
    );
}
