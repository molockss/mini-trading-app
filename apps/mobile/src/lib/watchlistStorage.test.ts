import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

const { parseSymbols } = await import('./watchlistStorage');

describe('parseSymbols', () => {
    it('reads a stored list', () => {
        expect(parseSymbols('["AAPL","MSFT"]')).toEqual(['AAPL', 'MSFT']);
    });

    it('falls back to empty for missing, corrupt or wrong-shaped data', () => {
        expect(parseSymbols(null)).toEqual([]);
        expect(parseSymbols('{oops')).toEqual([]);
        expect(parseSymbols('{"AAPL":true}')).toEqual([]);
        expect(parseSymbols('["AAPL",7,null]')).toEqual(['AAPL']);
    });
});
