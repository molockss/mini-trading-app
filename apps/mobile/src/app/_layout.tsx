import {
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    useFonts
} from '@expo-google-fonts/readex-pro';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MarketProvider } from '@trading/core/react';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { marketClient } from '@/lib/client';
import { useTheme } from '@/lib/theme';

export default function RootLayout() {
    const palette = useTheme();
    const [queryClient] = useState(() => new QueryClient());
    const [fontsLoaded, fontError] = useFonts({ ReadexPro_500Medium, ReadexPro_600SemiBold });

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') marketClient.socket.retryNow();
        });
        return () => subscription.remove();
    }, []);

    if (!fontsLoaded && !fontError) return null;

    return (
        <QueryClientProvider client={queryClient}>
            <MarketProvider client={marketClient}>
                <StatusBar style="auto" />
                <Stack
                    screenOptions={{
                        headerStyle: { backgroundColor: palette.surface },
                        headerTintColor: palette.text,
                        headerShadowVisible: false,
                        contentStyle: { backgroundColor: palette.background }
                    }}
                >
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="stocks/[symbol]" options={{ headerBackTitle: 'Markets' }} />
                </Stack>
            </MarketProvider>
        </QueryClientProvider>
    );
}
