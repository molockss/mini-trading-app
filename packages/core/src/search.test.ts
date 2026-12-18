import { describe, expect, it } from 'vitest';
import { MAX_SEARCH_RESULTS, hasMoreResults } from './search';

describe('hasMoreResults', () => {
    it('offers the full list only when matches were left out', () => {
        expect(hasMoreResults(MAX_SEARCH_RESULTS)).toBe(false);
        expect(hasMoreResults(MAX_SEARCH_RESULTS + 1)).toBe(true);
    });
});
