import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { firstPageOnly, isExpiredCursor, isShallow, refetchablePages } from '../pagedRefetch';
import type { StockListFilter } from '../queries';
import { stocksInfiniteQuery } from '../queries';
import { useMarketClient } from './MarketProvider';

export function useStockPages({ q, sort, sector }: StockListFilter) {
    const { api } = useMarketClient();
    const queryClient = useQueryClient();
    const options = useMemo(
        () => stocksInfiniteQuery(api, { q, sort, sector }),
        [api, q, sort, sector]
    );
    const { queryKey } = options;
    const list = useInfiniteQuery({
        ...options,
        placeholderData: keepPreviousData,
        refetchOnMount: isShallow,
        refetchOnReconnect: isShallow,
        refetchOnWindowFocus: isShallow
    });
    const { refetch, fetchNextPage, isFetchNextPageError } = list;

    const restart = useCallback(() => {
        queryClient.setQueryData(queryKey, refetchablePages);
        return refetch();
    }, [queryClient, queryKey, refetch]);
    const refresh = useCallback(() => {
        queryClient.setQueryData(queryKey, firstPageOnly);
        return refetch();
    }, [queryClient, queryKey, refetch]);
    const loadMore = useCallback(async () => {
        const { error } = await fetchNextPage();
        if (isExpiredCursor(error)) await restart();
    }, [fetchNextPage, restart]);
    const retry = useCallback(
        () => void (isFetchNextPageError ? loadMore() : refetch()),
        [isFetchNextPageError, loadMore, refetch]
    );
    const loadNext = useCallback(() => void loadMore(), [loadMore]);

    const pages = list.data?.pages;
    const stocks = useMemo(() => pages?.flatMap((page) => page.items) ?? [], [pages]);
    const stalled = list.isError && pages !== undefined;

    return {
        stocks,
        total: pages?.[0]?.total ?? 0,
        suggestion: pages?.[0]?.suggestion,
        waiting: pages === undefined && !list.isError,
        failed: list.isError && pages === undefined,
        switching: list.isPlaceholderData,
        retrying: list.isFetching,
        retry,
        complete: !list.hasNextPage && !list.isPlaceholderData,
        canLoadMore: list.hasNextPage && !list.isFetching && !list.isPlaceholderData && !stalled,
        loadingMore: list.isFetchingNextPage,
        stalled,
        loadMore: loadNext,
        restart,
        refresh
    };
}
