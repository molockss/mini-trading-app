import { describe, expect, it, vi } from 'vitest';
import type { WatchlistStorage } from './watchlistStore';
import { createWatchlistStore } from './watchlistStore';

function memoryStorage(initial: string[] = []): WatchlistStorage & { saved: string[] } {
    const storage = {
        saved: initial,
        read: async () => storage.saved,
        write: async (symbols: readonly string[]) => {
            storage.saved = [...symbols];
        }
    };
    return storage;
}

describe('watchlist store', () => {
    it('is empty until hydrated, then reflects storage', async () => {
        const store = createWatchlistStore(memoryStorage(['AAPL']));
        expect(store.getSnapshot()).toEqual([]);
        await store.hydrate();
        expect(store.getSnapshot()).toEqual(['AAPL']);
    });

    it('adds newest first, removes on second toggle and persists', async () => {
        const storage = memoryStorage(['AAPL']);
        const store = createWatchlistStore(storage);
        await store.hydrate();

        expect(await store.toggle('MSFT')).toBe(true);
        expect(store.getSnapshot()).toEqual(['MSFT', 'AAPL']);
        expect(storage.saved).toEqual(['MSFT', 'AAPL']);

        expect(await store.toggle('AAPL')).toBe(false);
        expect(storage.saved).toEqual(['MSFT']);
    });

    it('updates optimistically and rolls back when the write fails', async () => {
        const storage = memoryStorage(['AAPL']);
        const store = createWatchlistStore(storage);
        await store.hydrate();
        storage.write = () => Promise.reject(new Error('quota'));
        const listener = vi.fn();
        store.subscribe(listener);

        const pending = store.toggle('MSFT');
        expect(store.getSnapshot()).toEqual(['MSFT', 'AAPL']);
        await expect(pending).rejects.toThrow('quota');
        expect(store.getSnapshot()).toEqual(['AAPL']);
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('follows changes made elsewhere, such as another tab', async () => {
        let emit: (symbols: string[]) => void = () => {};
        const storage: WatchlistStorage = {
            ...memoryStorage(),
            subscribe(listener) {
                emit = listener;
                return () => {};
            }
        };
        const store = createWatchlistStore(storage);
        await store.hydrate();
        emit(['NVDA']);

        expect(store.getSnapshot()).toEqual(['NVDA']);
    });

    it('treats unreadable storage as an empty watchlist', async () => {
        const storage = memoryStorage();
        storage.read = () => Promise.reject(new Error('blocked'));
        const store = createWatchlistStore(storage);
        await store.hydrate();

        expect(store.getSnapshot()).toEqual([]);
        expect(store.isHydrated()).toBe(true);
    });
});
