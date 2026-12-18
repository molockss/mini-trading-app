import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WatchlistStorage } from '@trading/core';
import { parseStoredSymbols } from '@trading/core';

const KEY = 'watchlist:v1';

export const watchlistStorage: WatchlistStorage = {
    read: async () => parseStoredSymbols(await AsyncStorage.getItem(KEY)),
    write: (symbols) => AsyncStorage.setItem(KEY, JSON.stringify(symbols))
};
