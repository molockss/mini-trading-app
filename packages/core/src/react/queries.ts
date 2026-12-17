import { queryOptions } from '@tanstack/react-query';
import type { MarketApi } from '../api';
import type { Period } from '../contracts';

export const marketKeys = {
    stocks: ['stocks'] as const,
    stock: (symbol: string) => ['stocks', symbol] as const,
    history: (symbol: string, period: Period) => ['stocks', symbol, 'history', period] as const
};

export function stocksQuery(api: MarketApi) {
    return queryOptions({
        queryKey: marketKeys.stocks,
        queryFn: ({ signal }) => api.stocks(signal)
    });
}

export function stockQuery(api: MarketApi, symbol: string) {
    return queryOptions({
        queryKey: marketKeys.stock(symbol),
        queryFn: ({ signal }) => api.stock(symbol, signal)
    });
}

export function historyQuery(api: MarketApi, symbol: string, period: Period) {
    return queryOptions({
        queryKey: marketKeys.history(symbol, period),
        queryFn: ({ signal }) => api.history(symbol, period, signal),
        staleTime: period === '1D' ? 30_000 : 5 * 60_000
    });
}
