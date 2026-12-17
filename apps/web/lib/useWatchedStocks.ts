'use client';

import { useWatchlist } from '@trading/core/react';
import { useStocksBySymbol } from './useStocksBySymbol';

export function useWatchedStocks() {
    const { symbols, hydrated } = useWatchlist();
    return useStocksBySymbol(symbols, hydrated);
}
