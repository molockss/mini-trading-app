import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { stockSearchQuery } from '../queries';
import { MAX_SEARCH_RESULTS, SEARCH_DEBOUNCE_MS } from '../search';
import { useMarketClient } from './MarketProvider';

function useDebouncedText(text: string, delayMs: number): string {
    const [debounced, setDebounced] = useState(text);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(text), text ? delayMs : 0);
        return () => clearTimeout(timer);
    }, [text, delayMs]);

    return text === '' ? '' : debounced;
}

export function useStockSearch(text: string) {
    const typed = text.trim();
    const query = useDebouncedText(typed, SEARCH_DEBOUNCE_MS);
    const { api } = useMarketClient();
    const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery({
        ...stockSearchQuery(api, query, MAX_SEARCH_RESULTS),
        enabled: query !== '',
        placeholderData: keepPreviousData
    });
    const page = query ? data : undefined;
    const failed = query !== '' && isError && !isFetching;
    const retry = useCallback(() => void refetch(), [refetch]);

    return {
        query,
        results: page?.items ?? [],
        total: page?.total ?? 0,
        suggestion: page?.suggestion,
        failed,
        pending: typed !== '' && page === undefined && !failed,
        settled: page !== undefined && query === typed && !isPlaceholderData,
        retry
    };
}

export type StockSearch = ReturnType<typeof useStockSearch>;
