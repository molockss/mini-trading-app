import { describe, expect, it } from 'vitest';
import { moverEmptyLabel } from './movers';

describe('moverEmptyLabel', () => {
    it('talks about today while the market is open and the last session once it has shut', () => {
        expect(moverEmptyLabel('gainers', false)).toBe('discover.noGainers');
        expect(moverEmptyLabel('gainers', true)).toBe('discover.gainersAtClose');
        expect(moverEmptyLabel('losers', true)).toBe('discover.losersAtClose');
        expect(moverEmptyLabel('mostActive', true)).toBe('list.none');
    });
});
