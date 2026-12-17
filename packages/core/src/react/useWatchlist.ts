import { useEffect, useSyncExternalStore } from 'react';
import { useMarketClient } from './MarketProvider';

export function useWatchlist() {
    const { watchlist } = useMarketClient();

    useEffect(() => {
        void watchlist.hydrate();
    }, [watchlist]);

    const symbols = useSyncExternalStore(
        watchlist.subscribe,
        watchlist.getSnapshot,
        watchlist.getServerSnapshot
    );

    return { symbols, toggle: watchlist.toggle };
}

export function useIsWatched(symbol: string): boolean {
    const { watchlist } = useMarketClient();
    return useSyncExternalStore(
        watchlist.subscribe,
        () => watchlist.getSnapshot().includes(symbol),
        () => false
    );
}
