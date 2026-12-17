import type { Holding, StockSummary } from './contracts';
import type { PriceChange } from './money';
import { priceChange } from './money';

type Priced = Pick<StockSummary, 'symbol' | 'previousClose'>;

export interface PortfolioSummary {
    value: number;
    today: PriceChange;
    allTime: PriceChange;
}

export function holdingsValue(
    holdings: readonly Holding[],
    priceOf: (symbol: string) => number | undefined
): number {
    return holdings.reduce((total, holding) => {
        const price = priceOf(holding.symbol);
        return price === undefined ? total : total + holding.shares * price;
    }, 0);
}

export function listedHoldings(holdings: readonly Holding[], stocks: readonly Priced[]): Holding[] {
    const listed = new Set(stocks.map((stock) => stock.symbol));
    return holdings.filter((holding) => listed.has(holding.symbol));
}

export function summarisePortfolio(
    holdings: readonly Holding[],
    stocks: readonly Priced[],
    value: number
): PortfolioSummary {
    const closes = new Map(stocks.map((stock) => [stock.symbol, stock.previousClose]));
    const atPreviousClose = holdingsValue(holdings, (symbol) => closes.get(symbol));
    const cost = listedHoldings(holdings, stocks).reduce(
        (total, holding) => total + holding.shares * holding.averageCost,
        0
    );
    return {
        value,
        today: priceChange(value, atPreviousClose),
        allTime: priceChange(value, cost)
    };
}

export interface Position {
    shares: number;
    averageCost: number;
    value: number;
    today: PriceChange;
    total: PriceChange;
}

export function positionOf(holding: Holding, price: number, previousClose: number): Position {
    const value = holding.shares * price;
    return {
        shares: holding.shares,
        averageCost: holding.averageCost,
        value,
        today: priceChange(value, holding.shares * previousClose),
        total: priceChange(value, holding.shares * holding.averageCost)
    };
}
