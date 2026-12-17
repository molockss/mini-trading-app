import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocaleProvider } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import { getLocales } from 'expo-localization';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { resolveLocale } from './preferences';

const KEY = 'locale:v1';

interface LocaleControls {
    ready: boolean;
    setLocale(next: Locale): void;
}

const LocaleControlsContext = createContext<LocaleControls>({
    ready: false,
    setLocale: () => undefined
});

function deviceTags(): string[] {
    return getLocales().map((device) => device.languageTag);
}

export function AppLocaleProvider({ children }: { children: ReactNode }) {
    const [locale, setLocale] = useState<Locale>(() => resolveLocale(null, deviceTags()));
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void AsyncStorage.getItem(KEY)
            .catch(() => null)
            .then((saved) => {
                if (cancelled) return;
                setLocale(resolveLocale(saved, deviceTags()));
                setReady(true);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const controls: LocaleControls = {
        ready,
        setLocale: (next) => {
            setLocale(next);
            void AsyncStorage.setItem(KEY, next).catch(() => undefined);
        }
    };

    return (
        <LocaleControlsContext.Provider value={controls}>
            <LocaleProvider locale={locale}>{children}</LocaleProvider>
        </LocaleControlsContext.Provider>
    );
}

export function useSetLocale(): (next: Locale) => void {
    return useContext(LocaleControlsContext).setLocale;
}

export function useLocaleReady(): boolean {
    return useContext(LocaleControlsContext).ready;
}
