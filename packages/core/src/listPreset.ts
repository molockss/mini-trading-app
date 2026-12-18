import type { MessageKey, Translate } from '@trading/translations';
import type { Sector, StockSort } from './contracts';
import { sectorSchema, stockSortSchema } from './contracts';
import type { StockListFilter } from './queries';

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

type ListParam = string | string[] | null | undefined;
type ListParamName = 'view' | 'q' | 'sector' | 'sort';
export type ListParams = Partial<Record<ListParamName, ListParam>>;

function single(param: ListParam): string | undefined {
    return (Array.isArray(param) ? param[0] : param) ?? undefined;
}

export function parseListPreset(params: ListParams): ListPreset {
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

export function listLinkParams({ watching, q, sector, sort }: ListLink = {}) {
    return {
        ...(watching ? { view: 'watchlist' } : {}),
        ...(q ? { q } : {}),
        ...(sector ? { sector } : {}),
        ...(sort && sort !== DEFAULT_SORT ? { sort } : {})
    };
}
