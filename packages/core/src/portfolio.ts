import type { Holding, StockSummary } from './contracts';
import { MICRO_SHARES } from './contracts';
import type { PriceChange } from './money';
import { priceChange } from './money';

type Priced = Pick<StockSummary, 'symbol' | 'previousClose'>;

export interface PortfolioSummary {
    value: number;
    today: PriceChange;
    allTime: PriceChange;
}

function divideRounded(numerator: number, denominator: number): number {
    const remainder = numerator % denominator;
    return (numerator - remainder) / denominator + (remainder * 2 >= denominator ? 1 : 0);
}

export function positionValue(quantity: number, price: number): number {
    const whole = Math.trunc(quantity / MICRO_SHARES);
    const fraction = quantity % MICRO_SHARES;
    return whole * price + divideRounded(fraction * price, MICRO_SHARES);
}

export function formatQuantity(quantity: number): string {
    const whole = Math.trunc(quantity / MICRO_SHARES).toLocaleString('en-US');
    const fraction = String(quantity % MICRO_SHARES)
        .padStart(6, '0')
        .replace(/0+$/, '');
    return fraction ? `${whole}.${fraction}` : whole;
}

export function holdingsValue(
    holdings: readonly Holding[],
    priceOf: (symbol: string) => number | undefined
): number {
    return holdings.reduce((total, holding) => {
        const price = priceOf(holding.symbol);
        return price === undefined ? total : total + positionValue(holding.quantity, price);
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
        (total, holding) => total + positionValue(holding.quantity, holding.averageCost),
        0
    );
    return {
        value,
        today: priceChange(value, atPreviousClose),
        allTime: priceChange(value, cost)
    };
}

export interface Position {
    quantity: number;
    averageCost: number;
    value: number;
    today: PriceChange;
    total: PriceChange;
}

export function positionOf(holding: Holding, price: number, previousClose: number): Position {
    const value = positionValue(holding.quantity, price);
    return {
        quantity: holding.quantity,
        averageCost: holding.averageCost,
        value,
        today: priceChange(value, positionValue(holding.quantity, previousClose)),
        total: priceChange(value, positionValue(holding.quantity, holding.averageCost))
    };
}
