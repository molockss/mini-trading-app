import type { MarketOverview, StockSummary } from './contracts';
import { symbolSchema } from './contracts';

export const MAX_SUGGESTIONS = 5;
const MAX_SUGGESTIONS_WHEN_FOLLOWING = 3;

function isSymbol(value: unknown): value is string {
    return symbolSchema.safeParse(value).success;
}

export function requestableSymbols(symbols: readonly string[]): string[] {
    return [...new Set(symbols)].filter(isSymbol);
}

export function stocksInOrder(
    symbols: readonly string[],
    stocks: readonly StockSummary[]
): StockSummary[] {
    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    return requestableSymbols(symbols).flatMap((symbol) => bySymbol.get(symbol) ?? []);
}

export function parseStoredSymbols(raw: string | null): string[] {
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isSymbol) : [];
    } catch {
        return [];
    }
}

export function suggestedStocks(
    overview: MarketOverview | undefined,
    followed: readonly string[] = []
): StockSummary[] {
    const limit = followed.length === 0 ? MAX_SUGGESTIONS : MAX_SUGGESTIONS_WHEN_FOLLOWING;
    return (overview?.mostActive ?? [])
        .filter((stock) => !followed.includes(stock.symbol))
        .slice(0, limit);
}
