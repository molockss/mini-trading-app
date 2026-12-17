import type { RecentSearchesStorage } from '@trading/core';
import { symbolSchema } from '@trading/core';
import { z } from 'zod';

const KEY = 'recent-searches:v1';
const storedSchema = z.array(symbolSchema);

function parse(raw: string | null): string[] {
    if (!raw) return [];
    try {
        return storedSchema.parse(JSON.parse(raw));
    } catch {
        return [];
    }
}

export const localRecentSearchesStorage: RecentSearchesStorage = {
    async read() {
        return parse(localStorage.getItem(KEY));
    },
    async write(symbols) {
        localStorage.setItem(KEY, JSON.stringify(symbols));
    }
};
