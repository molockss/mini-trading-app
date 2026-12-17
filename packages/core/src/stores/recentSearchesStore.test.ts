import { describe, expect, it } from 'vitest';
import type { RecentSearchesStorage } from './recentSearchesStore';
import { MAX_RECENT_SEARCHES, createRecentSearchesStore } from './recentSearchesStore';

function memoryStorage(initial: unknown = []) {
    const storage = {
        saved: initial,
        read: async (): Promise<unknown> => storage.saved,
        write: async (symbols: readonly string[]) => {
            storage.saved = [...symbols];
        }
    };
    return storage satisfies RecentSearchesStorage;
}

describe('recent searches store', () => {
    it('is empty until hydrated, then reflects storage', async () => {
        const store = createRecentSearchesStore(memoryStorage(['AAPL', 'KO']));
        expect(store.getSnapshot()).toEqual([]);
        await store.hydrate();
        expect(store.getSnapshot()).toEqual(['AAPL', 'KO']);
    });

    it('puts the newest first, moves a repeat to the front and persists', async () => {
        const storage = memoryStorage(['AAPL', 'KO']);
        const store = createRecentSearchesStore(storage);

        await store.add('MSFT');
        expect(store.getSnapshot()).toEqual(['MSFT', 'AAPL', 'KO']);

        await store.add('KO');
        expect(store.getSnapshot()).toEqual(['KO', 'MSFT', 'AAPL']);
        expect(storage.saved).toEqual(['KO', 'MSFT', 'AAPL']);
    });

    it('keeps only the last five', async () => {
        const storage = memoryStorage();
        const store = createRecentSearchesStore(storage);
        for (const symbol of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) await store.add(symbol);

        expect(MAX_RECENT_SEARCHES).toBe(5);
        expect(store.getSnapshot()).toEqual(['G', 'F', 'E', 'D', 'C']);
        expect(storage.saved).toEqual(['G', 'F', 'E', 'D', 'C']);
    });

    it('clears the list and the storage', async () => {
        const storage = memoryStorage(['AAPL']);
        const store = createRecentSearchesStore(storage);

        await store.clear();

        expect(store.getSnapshot()).toEqual([]);
        expect(storage.saved).toEqual([]);
    });

    it.each([
        ['not a list', '{"oops":true}'],
        ['nothing', null],
        ['an object', { symbols: ['AAPL'] }]
    ])('starts empty when storage holds %s', async (_label, stored) => {
        const store = createRecentSearchesStore(memoryStorage(stored));
        await store.hydrate();
        expect(store.getSnapshot()).toEqual([]);
    });

    it('drops entries that are not symbols, repeats and anything past five', async () => {
        const stored = ['AAPL', 42, null, 'aapl', 'TOOLONG', 'AAPL', 'KO', 'V', 'MA', 'DIS', 'NKE'];
        const store = createRecentSearchesStore(memoryStorage(stored));
        await store.hydrate();
        expect(store.getSnapshot()).toEqual(['AAPL', 'KO', 'V', 'MA', 'DIS']);
    });

    it('starts empty when storage cannot be read', async () => {
        const storage = memoryStorage();
        storage.read = () => Promise.reject(new Error('locked'));
        const store = createRecentSearchesStore(storage);
        await store.hydrate();
        expect(store.getSnapshot()).toEqual([]);
    });

    it('ignores a symbol the server would reject', async () => {
        const storage = memoryStorage(['AAPL']);
        const store = createRecentSearchesStore(storage);
        await store.add('not a symbol');
        expect(store.getSnapshot()).toEqual([]);
        expect(storage.saved).toEqual(['AAPL']);
    });

    it('keeps the list in memory when a write fails, and writes again next time', async () => {
        const storage = memoryStorage();
        const store = createRecentSearchesStore(storage);
        const save = storage.write;
        storage.write = () => Promise.reject(new Error('quota'));

        await expect(store.add('AAPL')).resolves.toBeUndefined();
        expect(store.getSnapshot()).toEqual(['AAPL']);

        storage.write = save;
        await store.add('KO');
        expect(storage.saved).toEqual(['KO', 'AAPL']);
    });

    it('writes overlapping changes in the order they were made', async () => {
        const storage = memoryStorage();
        const store = createRecentSearchesStore(storage);
        await store.hydrate();

        await Promise.all([store.add('AAPL'), store.add('KO'), store.add('V')]);

        expect(store.getSnapshot()).toEqual(['V', 'KO', 'AAPL']);
        expect(storage.saved).toEqual(['V', 'KO', 'AAPL']);
    });

    it('notifies subscribers on change and stops after unsubscribe', async () => {
        const store = createRecentSearchesStore();
        await store.hydrate();
        let calls = 0;
        const unsubscribe = store.subscribe(() => (calls += 1));

        await store.add('AAPL');
        unsubscribe();
        await store.add('KO');

        expect(calls).toBe(1);
        expect(store.getServerSnapshot()).toEqual([]);
    });

    it('works without storage, for the length of the session', async () => {
        const store = createRecentSearchesStore();
        await store.add('AAPL');
        expect(store.getSnapshot()).toEqual(['AAPL']);
    });
});
