import type { Sector, StockSort } from '@trading/core';
import { sectorSchema, stockSortSchema } from '@trading/core';
import type { StockListFilter } from '@trading/core/queries';
import type { Translate } from '@trading/translations';

export const DISCOVER_PATH = '/markets';
export const LIST_PATH = '/markets/all';
export const DEFAULT_SORT: StockSort = 'marketCap';

export interface ListPreset {
    watching: boolean;
    q: string;
    sector: Sector | undefined;
    sort: StockSort;
}

interface ParamSource {
    get(name: string): string | null;
}

export function parseListPreset(params: ParamSource): ListPreset {
    const sector = sectorSchema.safeParse(params.get('sector'));
    const sort = stockSortSchema.safeParse(params.get('sort'));
    return {
        watching: params.get('view') === 'watchlist',
        q: params.get('q')?.trim() ?? '',
        sector: sector.success ? sector.data : undefined,
        sort: sort.success ? sort.data : DEFAULT_SORT
    };
}

export function listFilter({ q, sector, sort }: ListPreset): StockListFilter {
    return q ? { q, sector } : { sector, sort };
}

export function listTitle({ watching, q, sector }: ListPreset, t: Translate): string {
    if (watching) return t('nav.watchlist');
    if (q) return q;
    return sector ? t(`sector.${sector}`) : t('discover.allStocks');
}

interface ListLink {
    watching?: boolean;
    q?: string;
    sector?: Sector;
    sort?: StockSort;
}

export function listHref({ watching, q, sector, sort }: ListLink = {}): string {
    const query = new URLSearchParams();
    if (watching) query.set('view', 'watchlist');
    if (q) query.set('q', q);
    if (sector) query.set('sector', sector);
    if (sort && sort !== DEFAULT_SORT) query.set('sort', sort);
    const search = query.toString();
    return search ? `${LIST_PATH}?${search}` : LIST_PATH;
}

export function stockHref(symbol: string): string {
    return `/stocks/${symbol}`;
}
