import { useCallback, useEffect, useRef } from 'react';

export function useLoadAtEnd(canLoadMore: boolean, loadMore: () => void, listKey: string) {
    const waiting = useRef(false);
    const ready = useRef(canLoadMore);

    useEffect(() => {
        ready.current = canLoadMore;
        if (!canLoadMore || !waiting.current) return;
        waiting.current = false;
        loadMore();
    }, [canLoadMore, loadMore]);

    useEffect(
        () => () => {
            waiting.current = false;
        },
        [listKey]
    );

    return useCallback(() => {
        if (ready.current) loadMore();
        else waiting.current = true;
    }, [loadMore]);
}
