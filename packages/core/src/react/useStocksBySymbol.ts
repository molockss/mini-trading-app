import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { StockSummary } from '../contracts';
import { stocksBySymbolQuery } from '../queries';
import { requestableSymbols, stocksInOrder } from '../symbols';
import { useMarketClient } from './MarketProvider';
import { useWatchlist } from './useWatchlist';

const NONE: StockSummary[] = [];

export function useStocksBySymbol(symbols: readonly string[], ready = true) {
    const { api } = useMarketClient();
    const wanted = useMemo(() => requestableSymbols(symbols), [symbols]);
    const { data, isError, isFetching, refetch } = useQuery({
        ...stocksBySymbolQuery(api, wanted),
        enabled: ready && wanted.length > 0,
        placeholderData: keepPreviousData
    });
    const stocks = useMemo(() => (data ? stocksInOrder(wanted, data) : NONE), [wanted, data]);
    const waiting = !ready || (wanted.length > 0 && data === undefined && !isError);
    const retry = useCallback(() => void refetch(), [refetch]);

    return {
        stocks,
        waiting,
        failed: !waiting && isError && data === undefined,
        retrying: isFetching,
        retry,
        refetch
    };
}

export function useWatchedStocks() {
    const { symbols, hydrated } = useWatchlist();
    return useStocksBySymbol(symbols, hydrated);
}
