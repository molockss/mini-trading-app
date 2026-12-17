import type { Sector, StockSort } from '@trading/core';
import { sectorSchema, stockSortSchema } from '@trading/core';
import type { StockListFilter } from '@trading/core/react';
import type { MessageKey, Translate } from '@trading/translations';

export const LIST_PATH = '/stocks/list';
export const DEFAULT_SORT: StockSort = 'marketCap';

export const SORT_LABELS: Record<StockSort, MessageKey> = {
    marketCap: 'discover.sortMarketCap',
    gain: 'discover.sortGain',
    drop: 'discover.sortDrop',
    active: 'discover.sortActive',
    name: 'discover.sortName'
};

export interface ListPreset {
    watching: boolean;
    q: string;
    sector: Sector | undefined;
    sort: StockSort;
}

type RouteParam = string | string[] | undefined;

export interface ListRouteParams {
    view?: RouteParam;
    q?: RouteParam;
    sector?: RouteParam;
    sort?: RouteParam;
}

function single(param: RouteParam): string | undefined {
    return Array.isArray(param) ? param[0] : param;
}

export function parseListPreset(params: ListRouteParams): ListPreset {
    const sector = sectorSchema.safeParse(single(params.sector));
    const sort = stockSortSchema.safeParse(single(params.sort));
    return {
        watching: single(params.view) === 'watchlist',
        q: single(params.q)?.trim() ?? '',
        sector: sector.success ? sector.data : undefined,
        sort: sort.success ? sort.data : DEFAULT_SORT
    };
}

export function listFilter({ q, sector, sort }: ListPreset): StockListFilter {
    return q ? { q, sector } : { sector, sort };
}

export function isSortable({ watching, q }: ListPreset): boolean {
    return !watching && q === '';
}

export function listTitle({ watching, q, sector }: ListPreset, t: Translate): string {
    if (watching) return t('nav.watchlist');
    if (q) return q;
    return sector ? t(`sector.${sector}`) : t('discover.allStocks');
}

export interface ListLink {
    watching?: boolean;
    q?: string;
    sector?: Sector;
    sort?: StockSort;
}

export function listRoute({ watching, q, sector, sort }: ListLink = {}) {
    return {
        pathname: LIST_PATH,
        params: {
            ...(watching ? { view: 'watchlist' } : {}),
            ...(q ? { q } : {}),
            ...(sector ? { sector } : {}),
            ...(sort && sort !== DEFAULT_SORT ? { sort } : {})
        }
    } as const;
}
