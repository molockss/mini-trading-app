import { afterEach, describe, expect, it, vi } from 'vitest';
import { localRecentSearchesStorage as storage } from './recentSearchesStorage';

const KEY = 'recent-searches:v1';

describe('recent searches storage', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        localStorage.clear();
    });

    it('reads back what it wrote', async () => {
        await storage.write(['AAPL', 'MSFT']);

        expect(await storage.read()).toEqual(['AAPL', 'MSFT']);
    });

    it('reads nothing from an empty or corrupt entry and drops what is not a ticker', async () => {
        expect(await storage.read()).toEqual([]);

        localStorage.setItem(KEY, '{not json');
        expect(await storage.read()).toEqual([]);

        localStorage.setItem(KEY, JSON.stringify(['AAPL', 42]));
        expect(await storage.read()).toEqual(['AAPL']);
    });

    it('lets the store survive a browser that refuses storage', async () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('denied');
        });

        await expect(storage.read()).rejects.toThrow('denied');
    });
});
