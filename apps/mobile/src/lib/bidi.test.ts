import { describe, expect, it } from 'vitest';
import { isolate } from './bidi';

describe('isolate', () => {
    it('wraps text in a left-to-right isolate so signs stay with their number', () => {
        expect(isolate('+$1.20')).toBe('\u2066+$1.20\u2069');
        expect([...isolate('−1.24%')]).toHaveLength(8);
    });
});
