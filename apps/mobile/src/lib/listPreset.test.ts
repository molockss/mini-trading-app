import { createTranslator } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import { isSortable, listFilter, listRoute, listTitle, parseListPreset } from './listPreset';

const en = createTranslator('en');

describe('parseListPreset', () => {
    it('defaults to every stock by market cap', () => {
        expect(parseListPreset({})).toEqual({
            watching: false,
            q: '',
            sector: undefined,
            sort: 'marketCap'
        });
    });

    it('reads a sector, a sort and the watchlist view', () => {
        expect(parseListPreset({ sector: 'energy', sort: 'gain' })).toMatchObject({
            sector: 'energy',
            sort: 'gain'
        });
        expect(parseListPreset({ view: 'watchlist' }).watching).toBe(true);
    });

    it('ignores values the server would reject', () => {
        expect(parseListPreset({ sector: 'crypto', sort: 'random', view: 'mine' })).toEqual(
            parseListPreset({})
        );
    });

    it('takes the first value of a repeated parameter and trims the query', () => {
        expect(parseListPreset({ q: ['  app ', 'x'], sort: ['name', 'gain'] })).toMatchObject({
            q: 'app',
            sort: 'name'
        });
    });
});

describe('listFilter', () => {
    it('sorts a browsed list', () => {
        expect(listFilter(parseListPreset({ sector: 'energy', sort: 'drop' }))).toEqual({
            sector: 'energy',
            sort: 'drop'
        });
    });

    it('leaves a search in the order the server ranked it', () => {
        expect(listFilter(parseListPreset({ q: 'app', sort: 'name' }))).toEqual({
            q: 'app',
            sector: undefined
        });
    });
});

describe('isSortable', () => {
    it('offers sorting only where the order is not already meaningful', () => {
        expect(isSortable(parseListPreset({}))).toBe(true);
        expect(isSortable(parseListPreset({ sector: 'energy' }))).toBe(true);
        expect(isSortable(parseListPreset({ q: 'app' }))).toBe(false);
        expect(isSortable(parseListPreset({ view: 'watchlist' }))).toBe(false);
    });
});

describe('listTitle', () => {
    it('names the preset', () => {
        expect(listTitle(parseListPreset({}), en)).toBe('All stocks');
        expect(listTitle(parseListPreset({ sector: 'realEstate' }), en)).toBe('Real estate');
        expect(listTitle(parseListPreset({ q: 'app' }), en)).toBe('app');
        expect(listTitle(parseListPreset({ view: 'watchlist' }), en)).toBe('Watchlist');
    });
});

describe('listRoute', () => {
    it('round-trips through parseListPreset', () => {
        const link = { sector: 'energy', sort: 'gain' } as const;
        expect(parseListPreset(listRoute(link).params)).toMatchObject(link);
        expect(parseListPreset(listRoute({ watching: true }).params).watching).toBe(true);
        expect(parseListPreset(listRoute({ q: 'app' }).params).q).toBe('app');
    });

    it('leaves the defaults out of the route', () => {
        expect(listRoute({ sort: 'marketCap' })).toEqual({ pathname: '/stocks/list', params: {} });
    });
});
