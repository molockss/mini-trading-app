import { queryOptions } from '@tanstack/react-query';
import type { MarketApi } from '../api';
import type { Period } from '../contracts';

const MINUTE = 60_000;

export function stocksQuery(api: MarketApi) {
    return queryOptions({
        queryKey: ['stocks'] as const,
        queryFn: ({ signal }) => api.stocks(signal),
        staleTime: MINUTE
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
