'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MarketStatus } from '@trading/core';
import { createMarketClient } from '@trading/core';
import {
    LocaleProvider,
    MarketProvider,
    marketStatusQuery,
    useRefetchOnResync
} from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { publicApiUrl, publicWsUrl } from '@/lib/env';
import { previewsNewInvestor, withNewInvestorPreview } from '@/lib/newInvestor';
import { retryServerFaults } from '@/lib/queryRetry';
import { localRecentSearchesStorage } from '@/lib/recentSearchesStorage';
import { applyStoredTheme } from '@/lib/theme';
import { localWatchlistStorage } from '@/lib/watchlistStorage';

interface ProvidersProps {
    children: ReactNode;
    locale: Locale;
    marketStatus?: MarketStatus;
}

function RefetchOnResync() {
    useRefetchOnResync();
    return null;
}

export function Providers({ children, locale, marketStatus }: ProvidersProps) {
    const [market] = useState(() => {
        const client = createMarketClient({
            apiUrl: publicApiUrl,
            wsUrl: publicWsUrl,
            storage: localWatchlistStorage,
            recentSearchesStorage: localRecentSearchesStorage
        });
        return {
            ...client,
            api: withNewInvestorPreview(client.api, () => previewsNewInvestor(document.cookie))
        };
    });
    const [queryClient] = useState(() => {
        const client = new QueryClient({
            defaultOptions: { queries: { retry: retryServerFaults, refetchOnWindowFocus: false } }
        });
        if (marketStatus) {
            client.setQueryData(marketStatusQuery(market.api).queryKey, marketStatus);
        }
        return client;
    });

    useEffect(applyStoredTheme, []);

    useEffect(() => {
        const retry = () => {
            if (document.visibilityState === 'visible') market.socket.retryNow();
        };
        window.addEventListener('online', retry);
        document.addEventListener('visibilitychange', retry);
        return () => {
            window.removeEventListener('online', retry);
            document.removeEventListener('visibilitychange', retry);
        };
    }, [market]);

    return (
        <QueryClientProvider client={queryClient}>
            <LocaleProvider locale={locale}>
                <MarketProvider client={market}>
                    <RefetchOnResync />
                    {children}
                </MarketProvider>
            </LocaleProvider>
        </QueryClientProvider>
    );
}
