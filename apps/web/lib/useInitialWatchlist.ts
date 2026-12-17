'use client';

import { useWatchlist } from '@trading/core/react';
import { useState } from 'react';

export function useInitialWatchlist(): readonly string[] | undefined {
    const { symbols, hydrated } = useWatchlist();
    const [initial, setInitial] = useState<readonly string[]>();

    if (hydrated && initial === undefined) setInitial(symbols);

    return initial;
}
