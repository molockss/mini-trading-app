import { afterEach, describe, expect, it } from 'vitest';
import { parseWatchlistSize, rememberWatchlistSize } from './watchlistSize';

describe('the remembered watchlist size', () => {
    afterEach(() => {
        document.cookie = 'watchlist-size=; max-age=0; path=/';
    });

    it('is written where the server can read it before the first paint', () => {
        rememberWatchlistSize(3);

        expect(document.cookie).toContain('watchlist-size=3');
    });

    it('reads as an empty watchlist when missing or not a count', () => {
        expect(parseWatchlistSize('3')).toBe(3);
        expect(parseWatchlistSize(undefined)).toBe(0);
        expect(parseWatchlistSize('-2')).toBe(0);
        expect(parseWatchlistSize('many')).toBe(0);
    });
});
