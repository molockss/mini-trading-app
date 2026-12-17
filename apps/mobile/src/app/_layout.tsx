import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MarketProvider } from '@trading/core/react';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { AppRoot } from '@/components/AppRoot';
import { marketClient } from '@/lib/client';
import { AppLocaleProvider } from '@/lib/locale';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const [queryClient] = useState(() => new QueryClient());

    return (
        <QueryClientProvider client={queryClient}>
            <MarketProvider client={marketClient}>
                <AppLocaleProvider>
                    <AppRoot />
                </AppLocaleProvider>
            </MarketProvider>
        </QueryClientProvider>
    );
}
