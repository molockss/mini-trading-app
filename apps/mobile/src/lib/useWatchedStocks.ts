import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { StockSummary } from '@trading/core';
import { stocksBySymbolQuery, useMarketClient, useWatchlist } from '@trading/core/react';
import { requestableSymbols, stocksInOrder } from './symbols';

const NONE: StockSummary[] = [];

export function useStocksBySymbol(symbols: readonly string[], ready = true) {
    const { api } = useMarketClient();
    const wanted = requestableSymbols(symbols);
    const query = useQuery({
        ...stocksBySymbolQuery(api, wanted),
        enabled: wanted.length > 0,
        placeholderData: keepPreviousData
    });

    function stocks(): StockSummary[] | undefined {
        if (!ready) return undefined;
        if (wanted.length === 0) return NONE;
        return query.data && stocksInOrder(wanted, query.data);
    }

    return {
        stocks: stocks(),
        failed: query.isError,
        refetch: () => query.refetch()
    };
}

export function useWatchedStocks() {
    const { symbols, hydrated } = useWatchlist();
    return useStocksBySymbol(symbols, hydrated);
}
