import type { WatchlistStorage } from '@trading/core';
import { parseStoredSymbols } from '@trading/core';

const KEY = 'watchlist:v1';

export const localWatchlistStorage: WatchlistStorage = {
    async read() {
        return parseStoredSymbols(localStorage.getItem(KEY));
    },
    async write(symbols) {
        localStorage.setItem(KEY, JSON.stringify(symbols));
    },
    subscribe(listener) {
        const onStorage = (event: StorageEvent) => {
            if (event.key === KEY) listener(parseStoredSymbols(event.newValue));
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }
};
