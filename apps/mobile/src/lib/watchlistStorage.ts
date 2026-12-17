import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WatchlistStorage } from '@trading/core';

const KEY = 'watchlist:v1';

export function parseSymbols(raw: string | null): string[] {
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed)
            ? parsed.filter((item): item is string => typeof item === 'string')
            : [];
    } catch {
        return [];
    }
}

export const watchlistStorage: WatchlistStorage = {
    read: async () => parseSymbols(await AsyncStorage.getItem(KEY)),
    write: (symbols) => AsyncStorage.setItem(KEY, JSON.stringify(symbols))
};
