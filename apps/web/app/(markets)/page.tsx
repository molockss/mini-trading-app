import { HydrationBoundary } from '@tanstack/react-query';
import { DEFAULT_PERIOD } from '@trading/core';
import { historyQuery, marketOverviewQuery } from '@trading/core/queries';
import { Suspense } from 'react';
import { PortfolioHome } from '@/components/home/PortfolioHome';
import { prefetched } from '@/lib/hydration';
import { serverApi } from '@/lib/serverApi';
import { expectedWatchlistSize } from '@/lib/watchlistSizeCookie';

export default async function HomePage() {
    const portfolio = await serverApi.portfolio();
    const symbols = portfolio.holdings.map((holding) => holding.symbol);
    const [stocks, prefetch, watchlistSize] = await Promise.all([
        serverApi.stocksBySymbol(symbols),
        prefetched((queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(marketOverviewQuery(serverApi)),
                ...symbols.map((symbol) =>
                    queryClient.prefetchQuery(historyQuery(serverApi, symbol, DEFAULT_PERIOD))
                )
            ])
        ),
        expectedWatchlistSize()
    ]);

    return (
        <HydrationBoundary state={prefetch}>
            <Suspense>
                <PortfolioHome
                    portfolio={portfolio}
                    stocks={stocks}
                    watchlistSize={watchlistSize}
                />
            </Suspense>
        </HydrationBoundary>
    );
}
