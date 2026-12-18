import type { RecentSearchesStorage } from '@trading/core';
import { parseStoredSymbols } from '@trading/core';

const KEY = 'recent-searches:v1';

export const localRecentSearchesStorage: RecentSearchesStorage = {
    async read() {
        return parseStoredSymbols(localStorage.getItem(KEY));
    },
    async write(symbols) {
        localStorage.setItem(KEY, JSON.stringify(symbols));
    }
};
