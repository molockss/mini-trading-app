import { useSyncExternalStore } from 'react';
import { useMarketClient } from './MarketProvider';

export function useRecentSearches() {
    const { recentSearches } = useMarketClient();
    const symbols = useSyncExternalStore(
        recentSearches.subscribe,
        recentSearches.getSnapshot,
        recentSearches.getServerSnapshot
    );

    return { symbols, add: recentSearches.add, clear: recentSearches.clear };
}
