'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { stocksInfiniteQuery, useMarketClient } from '@trading/core/react';
import { useDebouncedValue } from './useDebouncedValue';

const DEBOUNCE_MS = 200;
const MAX_RESULTS = 20;

export function useStockSearch(text: string) {
    const typed = text.trim();
    const query = useDebouncedValue(typed, DEBOUNCE_MS);
    const { api } = useMarketClient();
    const search = useInfiniteQuery({
        ...stocksInfiniteQuery(api, query),
        enabled: query !== '',
        placeholderData: keepPreviousData
    });
    const page = query ? search.data?.pages[0] : undefined;
    const failed = query !== '' && search.isError && !search.isFetching;
    const settled = page !== undefined && query === typed && !search.isPlaceholderData;

    return {
        results: page?.items.slice(0, MAX_RESULTS) ?? [],
        total: page?.total ?? 0,
        failed,
        pending: typed !== '' && page === undefined && !failed,
        settled,
        retry: () => void search.refetch()
    };
}
