'use client';

import { useWatchlist } from '@trading/core/react';
import { useEffect } from 'react';
import { rememberWatchlistSize } from '@/lib/watchlistSize';

export function RememberWatchlistSize() {
    const { symbols, hydrated } = useWatchlist();
    const size = symbols.length;

    useEffect(() => {
        if (hydrated) rememberWatchlistSize(size);
    }, [hydrated, size]);

    return null;
}
