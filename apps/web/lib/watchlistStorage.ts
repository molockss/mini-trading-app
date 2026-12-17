import type { WatchlistStorage } from '@trading/core';
import { symbolSchema } from '@trading/core';
import { z } from 'zod';

const KEY = 'watchlist:v1';
const storedSchema = z.array(symbolSchema);

function parse(raw: string | null): string[] {
    if (!raw) return [];
    try {
        return storedSchema.parse(JSON.parse(raw));
    } catch {
        return [];
    }
}

export const localWatchlistStorage: WatchlistStorage = {
    async read() {
        return parse(localStorage.getItem(KEY));
    },
    async write(symbols) {
        localStorage.setItem(KEY, JSON.stringify(symbols));
    },
    subscribe(listener) {
        const onStorage = (event: StorageEvent) => {
            if (event.key === KEY) listener(parse(event.newValue));
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }
};
