import { describe, expect, it } from 'vitest';
import { listFilter, listHref, parseListPreset } from './listPreset';

const parse = (search: string) => parseListPreset(new URLSearchParams(search));

describe('list preset', () => {
    it('falls back to market cap and no sector when the URL is empty or invalid', () => {
        expect(parse('')).toEqual({ watching: false, q: '', sector: undefined, sort: 'marketCap' });
        expect(parse('sort=fastest&sector=crypto&view=grid')).toEqual(parse(''));
    });

    it('reads every preset a link can carry', () => {
        expect(parse('sector=energy&sort=drop')).toMatchObject({ sector: 'energy', sort: 'drop' });
        expect(parse('q=%20apple%20')).toMatchObject({ q: 'apple' });
        expect(parse('view=watchlist')).toMatchObject({ watching: true });
    });

    it('lets the server rank a search by relevance instead of sorting it', () => {
        expect(listFilter(parse('q=app&sort=gain'))).toEqual({ q: 'app', sector: undefined });
        expect(listFilter(parse('sector=energy'))).toEqual({ sector: 'energy', sort: 'marketCap' });
    });

    it('builds links that parse back to the same preset', () => {
        expect(listHref()).toBe('/markets/all');
        expect(listHref({ sort: 'marketCap' })).toBe('/markets/all');
        expect(listHref({ sector: 'energy', sort: 'gain' })).toBe(
            '/markets/all?sector=energy&sort=gain'
        );
        expect(listHref({ q: 'a b' })).toBe('/markets/all?q=a+b');
        expect(listHref({ watching: true })).toBe('/markets/all?view=watchlist');
    });
});
