import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import type { StockListFilter } from '@trading/core/react';
import {
    firstPageOnly,
    isExpiredCursor,
    isShallow,
    stocksInfiniteQuery,
    useMarketClient
} from '@trading/core/react';

const RETRIES = 1;

interface StockPagesOptions {
    enabled?: boolean;
    keepPrevious?: boolean;
}

export function useStockPages(
    filter: StockListFilter,
    { enabled = true, keepPrevious = false }: StockPagesOptions = {}
) {
    const { api } = useMarketClient();
    const queryClient = useQueryClient();
    const options = stocksInfiniteQuery(api, filter);
    const list = useInfiniteQuery({
        ...options,
        enabled,
        ...(keepPrevious ? { placeholderData: keepPreviousData } : {}),
        retry: (failures, error) => failures < RETRIES && !isExpiredCursor(error),
        refetchOnMount: isShallow,
        refetchOnReconnect: isShallow,
        refetchOnWindowFocus: isShallow
    });

    function refresh() {
        queryClient.setQueryData(options.queryKey, firstPageOnly);
        return list.refetch();
    }

    async function fetchMore() {
        const { error } = await list.fetchNextPage();
        if (isExpiredCursor(error)) {
            await queryClient.resetQueries({ queryKey: options.queryKey, exact: true });
        }
    }

    function loadMore() {
        if (list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) {
            void fetchMore();
        }
    }

    const pages = list.data?.pages;

    return {
        stocks: pages?.flatMap((page) => page.items),
        total: pages?.[0]?.total,
        failed: list.isError && pages === undefined,
        retry: () => void list.refetch(),
        refresh,
        loadMore,
        loadingMore: list.isFetchingNextPage,
        moreFailed: list.isFetchNextPageError,
        retryMore: () => void fetchMore(),
        complete: (pages?.length ?? 0) > 1 && !list.hasNextPage
    };
}
