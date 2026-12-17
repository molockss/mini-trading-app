'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMarketClient } from '@trading/core';
import { LocaleProvider, MarketProvider } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { publicApiUrl, publicWsUrl } from '@/lib/env';
import { applyStoredTheme } from '@/lib/theme';
import { localWatchlistStorage } from '@/lib/watchlistStorage';

export function Providers({ children, locale }: { children: ReactNode; locale: Locale }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } }
            })
    );
    const [market] = useState(() =>
        createMarketClient({
            apiUrl: publicApiUrl,
            wsUrl: publicWsUrl,
            storage: localWatchlistStorage
        })
    );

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
                <MarketProvider client={market}>{children}</MarketProvider>
            </LocaleProvider>
        </QueryClientProvider>
    );
}
