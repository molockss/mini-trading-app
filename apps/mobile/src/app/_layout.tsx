import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { retryServerFaults } from '@trading/core';
import { MarketProvider } from '@trading/core/react';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { AppRoot } from '@/components/AppRoot';
import { marketClient } from '@/lib/client';
import { AppLocaleProvider } from '@/lib/locale';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const [queryClient] = useState(
        () => new QueryClient({ defaultOptions: { queries: { retry: retryServerFaults } } })
    );

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) =>
            focusManager.setFocused(state === 'active')
        );
        return () => subscription.remove();
    }, []);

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
