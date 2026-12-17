import { describe, expect, it } from 'vitest';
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

    it('updates before the write finishes and rolls back when it fails', async () => {
        const storage = memoryStorage(['AAPL']);
        const store = createWatchlistStore(storage);
        await store.hydrate();
        let fail: (error: Error) => void = () => {};
        storage.write = () => new Promise((_resolve, reject) => (fail = reject));

        const pending = store.toggle('MSFT');
        await Promise.resolve();
        expect(store.getSnapshot()).toEqual(['MSFT', 'AAPL']);

        await Promise.resolve();
        fail(new Error('quota'));
        await expect(pending).rejects.toThrow('quota');
        expect(store.getSnapshot()).toEqual(['AAPL']);
    });

    it('rolls back only the failed change when two toggles overlap', async () => {
        const storage = memoryStorage();
        const store = createWatchlistStore(storage);
        await store.hydrate();
        const save = storage.write;
        let calls = 0;
        storage.write = (symbols) => {
            calls += 1;
            return calls === 1 ? Promise.reject(new Error('quota')) : save(symbols);
        };

        const first = store.toggle('AAPL');
        const second = store.toggle('MSFT');
        await expect(first).rejects.toThrow('quota');
        await second;

        expect(store.getSnapshot()).toEqual(['MSFT']);
    });

    it('waits for stored symbols before applying a toggle', async () => {
        const storage = memoryStorage(['AAPL', 'MSFT']);
        const store = createWatchlistStore(storage);

        await store.toggle('NVDA');

        expect(store.getSnapshot()).toEqual(['NVDA', 'AAPL', 'MSFT']);
        expect(storage.saved).toEqual(['NVDA', 'AAPL', 'MSFT']);
    });

    it('drops duplicates from stored data', async () => {
        const store = createWatchlistStore(memoryStorage(['AAPL', 'AAPL', 'MSFT', 'AAPL']));
        await store.hydrate();
        expect(store.getSnapshot()).toEqual(['AAPL', 'MSFT']);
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
