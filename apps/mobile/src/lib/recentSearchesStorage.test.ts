import { createRecentSearchesStore } from '@trading/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const saved = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
    default: {
        getItem: async (key: string) => saved.get(key) ?? null,
        setItem: async (key: string, value: string) => void saved.set(key, value)
    }
}));

const { recentSearchesStorage } = await import('./recentSearchesStorage');

describe('recentSearchesStorage', () => {
    beforeEach(() => saved.clear());

    it('reads nothing before anything was searched, and survives corrupt data', async () => {
        expect(await recentSearchesStorage.read()).toEqual([]);
        saved.set('recentSearches:v1', '{oops');
        expect(await recentSearchesStorage.read()).toEqual([]);
    });

    it('brings back what the store wrote, newest first, in a new session', async () => {
        const first = createRecentSearchesStore(recentSearchesStorage);
        await first.add('AAPL');
        await first.add('MSFT');

        const second = createRecentSearchesStore(recentSearchesStorage);
        await second.hydrate();
        expect(second.getSnapshot()).toEqual(['MSFT', 'AAPL']);
    });

    it('stays empty after a clear', async () => {
        const store = createRecentSearchesStore(recentSearchesStorage);
        await store.add('AAPL');
        await store.clear();
        expect(await recentSearchesStorage.read()).toEqual([]);
    });
});
