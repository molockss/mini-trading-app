import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { MarketApi } from '../../api';
import { createMarketApi } from '../../api';
import type { MarketClient } from '../../client';
import { createQuoteStore } from '../../stores/quoteStore';
import { createRecentSearchesStore } from '../../stores/recentSearchesStore';
import { createWatchlistStore } from '../../stores/watchlistStore';
import { MarketProvider } from '../MarketProvider';

export function createFakeClient(api: Partial<MarketApi> = {}) {
    const subscribed: string[] = [];
    const client: MarketClient = {
        api: {
            ...createMarketApi('http://api', () => Promise.reject(new Error('offline'))),
            ...api
        },
        socket: {
            subscribe: (symbol: string) => {
                subscribed.push(symbol);
                return () => undefined;
            }
        } as MarketClient['socket'],
        quotes: createQuoteStore((flush) => flush()),
        watchlist: createWatchlistStore({ read: async () => [], write: async () => undefined }),
        recentSearches: createRecentSearchesStore(),
        onResync: () => () => undefined,
        close: () => undefined
    };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
            <MarketProvider client={client}>{children}</MarketProvider>
        </QueryClientProvider>
    );
    return { client, queryClient, subscribed, wrapper };
}
