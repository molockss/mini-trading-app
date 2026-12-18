'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MarketStatus } from '@trading/core';
import { createIdleCloser, createMarketClient, retryServerFaults } from '@trading/core';
import {
    LocaleProvider,
    MarketProvider,
    marketStatusQuery,
    useRefetchOnResync,
    useRefetchOnSessionChange
} from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { publicApiUrl, publicWsUrl } from '@/lib/env';
import { previewsNewInvestor, withNewInvestorPreview } from '@/lib/newInvestor';
import { localRecentSearchesStorage } from '@/lib/recentSearchesStorage';
import { RememberWatchlistSize } from '@/components/RememberWatchlistSize';
import { ThemeBoot } from '@/components/ThemeBoot';
import { applyStoredTheme } from '@/lib/theme';
import { localWatchlistStorage } from '@/lib/watchlistStorage';

const HIDDEN_BEFORE_CLOSE_MS = 30_000;

interface ProvidersProps {
    children: ReactNode;
    locale: Locale;
    marketStatus?: MarketStatus;
}

function KeepQueriesFresh() {
    useRefetchOnResync();
    useRefetchOnSessionChange();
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
        const idle = createIdleCloser(market, { delayMs: HIDDEN_BEFORE_CLOSE_MS });
        const retry = () => market.socket.retryNow();
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') return idle.hidden();
            idle.visible();
            retry();
        };
        window.addEventListener('online', retry);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            idle.dispose();
            window.removeEventListener('online', retry);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [market]);

    return (
        <QueryClientProvider client={queryClient}>
            <LocaleProvider locale={locale}>
                <MarketProvider client={market}>
                    <KeepQueriesFresh />
                    <RememberWatchlistSize />
                    <ThemeBoot />
                    {children}
                </MarketProvider>
            </LocaleProvider>
        </QueryClientProvider>
    );
}
