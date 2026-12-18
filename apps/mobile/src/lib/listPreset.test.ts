import { parseListPreset } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { listRoute } from './listPreset';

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
