'use client';

import { useInitialWatchlist } from './useInitialWatchlist';

export function useWatchlistStartedEmpty(): boolean {
    return useInitialWatchlist()?.length === 0;
}
