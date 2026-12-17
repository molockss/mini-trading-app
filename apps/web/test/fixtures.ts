import type { StockSummary } from '@trading/core';

export const SNAPSHOT_TS = 1_700_000_000_000;

export function stock(
    overrides: Partial<StockSummary> & Pick<StockSummary, 'symbol'>
): StockSummary {
    return {
        name: overrides.symbol,
        exchange: 'NASDAQ',
        currency: 'USD',
        price: 15_000,
        previousClose: 14_000,
        sparkline: [14_000, 14_500, 15_000],
        updatedAt: SNAPSHOT_TS,
        ...overrides
    };
}
