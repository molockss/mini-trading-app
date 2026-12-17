'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { stocksBySymbolQuery, useMarketClient } from '@trading/core/react';

export function useStocksBySymbol(symbols: readonly string[], ready = true) {
    const { api } = useMarketClient();
    const wanted = [...new Set(symbols)];
    const query = useQuery({
        ...stocksBySymbolQuery(api, wanted),
        enabled: ready && wanted.length > 0,
        placeholderData: keepPreviousData
    });

    const bySymbol = new Map(query.data?.map((stock) => [stock.symbol, stock]));
    const waiting = !ready || (wanted.length > 0 && query.data === undefined && !query.isError);

    return {
        stocks: wanted.flatMap((symbol) => bySymbol.get(symbol) ?? []),
        waiting,
        failed: !waiting && query.isError && query.data === undefined,
        retrying: query.isFetching,
        retry: () => void query.refetch()
    };
}
