import {
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    useFonts
} from '@expo-google-fonts/readex-pro';
import { createIdleCloser } from '@trading/core';
import { useRefetchOnResync, useRefetchOnSessionChange } from '@trading/core/react';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { restoreAppearance } from '@/lib/appearance';
import { marketClient } from '@/lib/client';
import { useLocaleReady } from '@/lib/locale';
import { restoreNewInvestor } from '@/lib/newInvestor';
import { useTheme } from '@/lib/theme';
import { DirectionView } from './DirectionView';
import { SplashIntro } from './SplashIntro';

const BACKGROUND_CLOSE_MS = 30_000;

export function AppRoot() {
    const palette = useTheme();
    const [fontsLoaded, fontError] = useFonts({
        ReadexPro_400Regular,
        ReadexPro_500Medium,
        ReadexPro_600SemiBold
    });
    const localeReady = useLocaleReady();
    const [preferencesReady, setPreferencesReady] = useState(false);
    const [introDone, setIntroDone] = useState(false);
    useRefetchOnResync();
    useRefetchOnSessionChange();
    const ready = (fontsLoaded || fontError !== null) && localeReady && preferencesReady;

    useEffect(() => {
        void Promise.all([restoreAppearance(), restoreNewInvestor()]).finally(() =>
            setPreferencesReady(true)
        );
    }, []);

    useEffect(() => {
        if (ready) void SplashScreen.hideAsync();
    }, [ready]);

    useEffect(() => {
        const idle = createIdleCloser(marketClient, { delayMs: BACKGROUND_CLOSE_MS });
        const subscription = AppState.addEventListener('change', (state) => {
            if (state !== 'active') return idle.hidden();
            idle.visible();
            marketClient.socket.retryNow();
        });
        return () => {
            subscription.remove();
            idle.dispose();
        };
    }, []);

    if (!ready) return null;

    return (
        <DirectionView>
            <StatusBar style="auto" />
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: palette.background }
                }}
            />
            {!introDone && <SplashIntro onDone={() => setIntroDone(true)} />}
        </DirectionView>
    );
}
