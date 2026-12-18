import { describe, expect, it } from 'vitest';
import { isolate } from './bidi';

describe('isolate', () => {
    it('wraps text in a first-strong isolate so it keeps its own direction inside a sentence', () => {
        expect(isolate('+$1.20')).toBe('\u2068+$1.20\u2069');
        expect(isolate('6:30 م')).toBe('\u20686:30 م\u2069');
        expect([...isolate('−1.24%')]).toHaveLength(8);
    });
});
