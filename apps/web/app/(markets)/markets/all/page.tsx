import { HydrationBoundary } from '@tanstack/react-query';
import { marketOverviewQuery, stocksInfiniteQuery } from '@trading/core/queries';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StockListScreen } from '@/components/list/StockListScreen';
import { StockListSkeleton } from '@/components/Skeleton';
import { prefetched } from '@/lib/hydration';
import { listFilter, listTitle, parseListPreset } from '@/lib/listPreset';
import { getTranslator } from '@/lib/locale';
import type { RouteSearchParams } from '@/lib/searchParams';
import { toSearchParams } from '@/lib/searchParams';
import { serverApi } from '@/lib/serverApi';

interface StockListPageProps {
    searchParams: Promise<RouteSearchParams>;
}

export async function generateMetadata({ searchParams }: StockListPageProps): Promise<Metadata> {
    const preset = parseListPreset(toSearchParams(await searchParams));
    return { title: listTitle(preset, await getTranslator()) };
}

export default async function StockListPage({ searchParams }: StockListPageProps) {
    const preset = parseListPreset(toSearchParams(await searchParams));
    const firstPaint = await prefetched((queryClient) =>
        preset.watching
            ? queryClient.prefetchQuery(marketOverviewQuery(serverApi))
            : queryClient.prefetchInfiniteQuery(stocksInfiniteQuery(serverApi, listFilter(preset)))
    );

    return (
        <HydrationBoundary state={firstPaint}>
            <Suspense fallback={<StockListSkeleton />}>
                <StockListScreen />
            </Suspense>
        </HydrationBoundary>
    );
}
