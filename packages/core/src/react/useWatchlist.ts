import { useSyncExternalStore } from 'react';
import { useMarketClient } from './MarketProvider';

export function useWatchlist() {
    const { watchlist } = useMarketClient();
    const symbols = useSyncExternalStore(
        watchlist.subscribe,
        watchlist.getSnapshot,
        watchlist.getServerSnapshot
    );
    const hydrated = useSyncExternalStore(watchlist.subscribe, watchlist.isHydrated, () => false);

    return { symbols, hydrated };
}

export function useToggleWatched(): (symbol: string) => Promise<boolean> {
    return useMarketClient().watchlist.toggle;
}

export function useIsWatched(symbol: string): boolean {
    const { watchlist } = useMarketClient();
    return useSyncExternalStore(
        watchlist.subscribe,
        () => watchlist.getSnapshot().includes(symbol),
        () => false
    );
}
