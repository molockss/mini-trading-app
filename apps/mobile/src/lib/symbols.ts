import type { StockSummary } from '@trading/core';
import { symbolSchema } from '@trading/core';

export function requestableSymbols(symbols: readonly string[]): string[] {
    return [...new Set(symbols)].filter((symbol) => symbolSchema.safeParse(symbol).success);
}

export function stocksInOrder(
    symbols: readonly string[],
    stocks: readonly StockSummary[]
): StockSummary[] {
    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    return requestableSymbols(symbols).flatMap((symbol) => bySymbol.get(symbol) ?? []);
}
