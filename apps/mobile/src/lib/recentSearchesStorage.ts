import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RecentSearchesStorage } from '@trading/core';
import { parseSymbols } from './watchlistStorage';

const KEY = 'recentSearches:v1';

export const recentSearchesStorage: RecentSearchesStorage = {
    read: async () => parseSymbols(await AsyncStorage.getItem(KEY)),
    write: (symbols) => AsyncStorage.setItem(KEY, JSON.stringify(symbols))
};
