import {
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    useFonts
} from '@expo-google-fonts/readex-pro';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { restoreAppearance } from '@/lib/appearance';
import { marketClient } from '@/lib/client';
import { useLocaleReady } from '@/lib/locale';
import { useTheme } from '@/lib/theme';
import { DirectionView } from './DirectionView';
import { SplashIntro } from './SplashIntro';

export function AppRoot() {
    const palette = useTheme();
    const [fontsLoaded, fontError] = useFonts({ ReadexPro_500Medium, ReadexPro_600SemiBold });
    const localeReady = useLocaleReady();
    const [appearanceReady, setAppearanceReady] = useState(false);
    const [introDone, setIntroDone] = useState(false);
    const ready = (fontsLoaded || fontError !== null) && localeReady && appearanceReady;

    useEffect(() => {
        void restoreAppearance().finally(() => setAppearanceReady(true));
    }, []);

    useEffect(() => {
        if (ready) void SplashScreen.hideAsync();
    }, [ready]);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') marketClient.socket.retryNow();
        });
        return () => subscription.remove();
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
