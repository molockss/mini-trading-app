import type { StockSummary } from '@trading/core';

export const MAX_SEARCH_RESULTS = 20;
export const SEARCH_DELAY_MS = 250;

export function topResults(stocks: readonly StockSummary[]): readonly StockSummary[] {
    return stocks.slice(0, MAX_SEARCH_RESULTS);
}

export function hasMoreResults(total: number): boolean {
    return total > MAX_SEARCH_RESULTS;
}
