import type { StockSummary } from '@trading/core';

export function suggestedStocks(
    mostActive: readonly StockSummary[],
    followed: readonly string[],
    limit: number
): StockSummary[] {
    return mostActive.filter((stock) => !followed.includes(stock.symbol)).slice(0, limit);
}
