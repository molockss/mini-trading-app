import { queryOptions } from '@tanstack/react-query';
import type { MarketApi } from '../api';
import type { Period } from '../contracts';

const MINUTE = 60_000;

export function historyQuery(api: MarketApi, symbol: string, period: Period) {
    const freshFor = period === '1D' ? MINUTE : 5 * MINUTE;
    return queryOptions({
        queryKey: ['stocks', symbol, 'history', period] as const,
        queryFn: ({ signal }) => api.history(symbol, period, signal),
        staleTime: freshFor,
        refetchInterval: freshFor
    });
}
