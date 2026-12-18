import { parseListPreset } from '@trading/core';
import { HydrationBoundary } from '@tanstack/react-query';
import { marketOverviewQuery } from '@trading/core/queries';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MarketsDiscovery } from '@/components/discover/MarketsDiscovery';
import { StatusChips } from '@/components/StatusChips';
import { prefetched } from '@/lib/hydration';
import { listHref } from '@/lib/listPreset';
import { getTranslator } from '@/lib/locale';
import type { RouteSearchParams } from '@/lib/searchParams';
import { serverApi } from '@/lib/serverApi';
import { expectedWatchlistSize } from '@/lib/watchlistSizeCookie';

interface MarketsPageProps {
    searchParams: Promise<RouteSearchParams>;
}

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslator())('nav.markets') };
}

export default async function MarketsPage({ searchParams }: MarketsPageProps) {
    const { watching, q } = parseListPreset(await searchParams);
    if (watching || q) redirect(listHref({ watching, q }));

    const [t, watchlistSize, overview] = await Promise.all([
        getTranslator(),
        expectedWatchlistSize(),
        prefetched((queryClient) => queryClient.prefetchQuery(marketOverviewQuery(serverApi)))
    ]);

    return (
        <>
            <div className="relative mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h1 className="font-display text-[24px] leading-8 font-semibold">
                    {t('nav.markets')}
                </h1>
                <StatusChips />
            </div>
            <HydrationBoundary state={overview}>
                <MarketsDiscovery watchlistSize={watchlistSize} />
            </HydrationBoundary>
        </>
    );
}
