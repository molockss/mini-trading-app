'use client';

import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import type { StockListFilter } from '@trading/core/queries';
import {
    isExpiredCursor,
    isShallow,
    refetchablePages,
    stocksInfiniteQuery,
    useMarketClient
} from '@trading/core/react';

export function useStockPages(filter: StockListFilter) {
    const { api } = useMarketClient();
    const queryClient = useQueryClient();
    const options = stocksInfiniteQuery(api, filter);
    const list = useInfiniteQuery({
        ...options,
        placeholderData: keepPreviousData,
        refetchOnMount: isShallow,
        refetchOnReconnect: isShallow,
        refetchOnWindowFocus: isShallow
    });

    const restart = () => {
        queryClient.setQueryData(options.queryKey, refetchablePages);
        return list.refetch();
    };
    const loadMore = async () => {
        const { error } = await list.fetchNextPage();
        if (isExpiredCursor(error)) await restart();
    };

    const waiting = list.data === undefined && !list.isError;
    const stalled = list.isError && list.data !== undefined;

    return {
        stocks: list.data?.pages.flatMap((page) => page.items) ?? [],
        total: list.data?.pages[0]?.total ?? 0,
        waiting,
        failed: list.isError && list.data === undefined,
        switching: list.isPlaceholderData,
        retrying: list.isFetching,
        retry: () => void (list.isFetchNextPageError ? loadMore() : list.refetch()),
        complete: !list.hasNextPage && !list.isPlaceholderData,
        canLoadMore: list.hasNextPage && !list.isFetching && !list.isPlaceholderData && !stalled,
        loadingMore: list.isFetchingNextPage,
        stalled,
        loadMore: () => void loadMore()
    };
}
