import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type { MarketApi } from '../api';
import type { Period, Sector, StockSort } from '../contracts';

const MINUTE = 60_000;

export interface StockListFilter {
    q?: string | undefined;
    sort?: StockSort | undefined;
    sector?: Sector | undefined;
}

export function stocksInfiniteQuery(api: MarketApi, filter: string | StockListFilter = '') {
    const {
        q = '',
        sort,
        sector
    }: StockListFilter = typeof filter === 'string' ? { q: filter } : filter;
    const search = q.trim();
    return infiniteQueryOptions({
        queryKey: ['stocks', 'list', search, sort ?? null, sector ?? null] as const,
        queryFn: ({ pageParam, signal }) =>
            api.stocks({ q: search, sort, sector, cursor: pageParam }, signal),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
        staleTime: MINUTE
    });
}

export function stocksBySymbolQuery(api: MarketApi, symbols: readonly string[]) {
    const sorted = [...symbols].sort();
    return queryOptions({
        queryKey: ['stocks', 'bySymbol', sorted] as const,
        queryFn: ({ signal }) => api.stocksBySymbol(sorted, signal),
        staleTime: MINUTE
    });
}

export function moversQuery(api: MarketApi, limit = 4) {
    return queryOptions({
        queryKey: ['movers', limit] as const,
        queryFn: ({ signal }) => api.movers(limit, signal),
        staleTime: MINUTE / 2,
        refetchInterval: MINUTE / 2
    });
}

export function marketOverviewQuery(api: MarketApi) {
    return queryOptions({
        queryKey: ['markets', 'overview'] as const,
        queryFn: ({ signal }) => api.overview(signal),
        staleTime: MINUTE / 2,
        refetchInterval: MINUTE / 2
    });
}

export function marketStatusQuery(api: MarketApi) {
    return queryOptions({
        queryKey: ['market'] as const,
        queryFn: ({ signal }) => api.market(signal),
        staleTime: MINUTE,
        refetchInterval: MINUTE
    });
}

export function portfolioQuery(api: MarketApi) {
    return queryOptions({
        queryKey: ['portfolio'] as const,
        queryFn: ({ signal }) => api.portfolio(signal),
        staleTime: 5 * MINUTE
    });
}

export function stockQuery(api: MarketApi, symbol: string) {
    return queryOptions({
        queryKey: ['stocks', symbol] as const,
        queryFn: ({ signal }) => api.stock(symbol, signal),
        staleTime: MINUTE
    });
}

export function historyQuery(api: MarketApi, symbol: string, period: Period) {
    const freshFor = period === '1D' ? MINUTE : 5 * MINUTE;
    return queryOptions({
        queryKey: ['stocks', symbol, 'history', period] as const,
        queryFn: ({ signal }) => api.history(symbol, period, signal),
        staleTime: freshFor,
        refetchInterval: freshFor
    });
}
