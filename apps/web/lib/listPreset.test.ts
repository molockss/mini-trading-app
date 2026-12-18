import { parseListPreset } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { listHref } from './listPreset';

describe('list links', () => {
    it('builds links that parse back to the same preset', () => {
        expect(listHref()).toBe('/markets/all');
        expect(listHref({ sort: 'marketCap' })).toBe('/markets/all');
        expect(listHref({ sector: 'energy', sort: 'gain' })).toBe(
            '/markets/all?sector=energy&sort=gain'
        );
        expect(listHref({ q: 'a b' })).toBe('/markets/all?q=a+b');
        expect(listHref({ watching: true })).toBe('/markets/all?view=watchlist');

        const search = new URL(listHref({ sector: 'energy', sort: 'gain' }), 'http://x').search;
        expect(parseListPreset(Object.fromEntries(new URLSearchParams(search)))).toMatchObject({
            sector: 'energy',
            sort: 'gain'
        });
    });
});
