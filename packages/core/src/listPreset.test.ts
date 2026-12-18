import { createTranslator } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import { STOCK_SORTS } from './contracts';
import {
    SORT_LABELS,
    isSortable,
    listFilter,
    listLinkParams,
    listTitle,
    parseListPreset
} from './listPreset';

const en = createTranslator('en');
const fromUrl = (search: string) =>
    parseListPreset(Object.fromEntries(new URLSearchParams(search)));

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

    it('falls back to market cap and no sector when a URL is empty or invalid', () => {
        expect(fromUrl('')).toEqual({
            watching: false,
            q: '',
            sector: undefined,
            sort: 'marketCap'
        });
        expect(fromUrl('sort=fastest&sector=crypto&view=grid')).toEqual(fromUrl(''));
        expect(parseListPreset({ q: null, sort: null })).toEqual(fromUrl(''));
    });

    it('reads every preset a URL can carry', () => {
        expect(fromUrl('sector=energy&sort=drop')).toMatchObject({
            sector: 'energy',
            sort: 'drop'
        });
        expect(fromUrl('q=%20apple%20')).toMatchObject({ q: 'apple' });
        expect(fromUrl('view=watchlist')).toMatchObject({ watching: true });
    });
});

describe('listFilter', () => {
    it('sorts a browsed list', () => {
        expect(listFilter(parseListPreset({ sector: 'energy', sort: 'drop' }))).toEqual({
            sector: 'energy',
            sort: 'drop'
        });
        expect(listFilter(fromUrl('sector=energy'))).toEqual({
            sector: 'energy',
            sort: 'marketCap'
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

describe('listLinkParams', () => {
    it('round-trips through parseListPreset', () => {
        const link = { sector: 'energy', sort: 'gain' } as const;
        expect(parseListPreset(listLinkParams(link))).toMatchObject(link);
        expect(parseListPreset(listLinkParams({ watching: true })).watching).toBe(true);
        expect(parseListPreset(listLinkParams({ q: 'app' })).q).toBe('app');
    });

    it('leaves the defaults out, in a fixed order', () => {
        expect(listLinkParams()).toEqual({});
        expect(listLinkParams({ sort: 'marketCap' })).toEqual({});
        expect(Object.keys(listLinkParams({ sort: 'gain', sector: 'energy', q: 'a' }))).toEqual([
            'q',
            'sector',
            'sort'
        ]);
    });
});

describe('SORT_LABELS', () => {
    it('has a translated label for every sort the server accepts', () => {
        for (const sort of STOCK_SORTS) expect(en(SORT_LABELS[sort])).not.toBe(SORT_LABELS[sort]);
    });
});
