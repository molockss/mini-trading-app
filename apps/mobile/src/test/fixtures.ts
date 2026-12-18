import type {
    MarketOverview,
    MarketStatus,
    StockDetail,
    StockPage,
    StockSummary
} from '@trading/core';

export const SNAPSHOT_TS = 1_700_000_000_000;

export function stock(
    overrides: Partial<StockSummary> & Pick<StockSummary, 'symbol'>
): StockSummary {
    return {
        name: overrides.symbol,
        exchange: 'NASDAQ',
        sector: 'technology',
        currency: 'USD',
        price: 15_000,
        previousClose: 14_000,
        marketCap: 15_000_000_000,
        volume: 1_000_000,
        sparkline: [14_000, 14_500, 15_000],
        updatedAt: SNAPSHOT_TS,
        ...overrides
    };
}

export function stockPage(items: StockSummary[], overrides: Partial<StockPage> = {}): StockPage {
    return { items, nextCursor: null, total: items.length, ...overrides };
}

export function marketStatus(overrides: Partial<MarketStatus> = {}): MarketStatus {
    return {
        status: 'open',
        opensAt: '2026-12-18T14:30:00.000Z',
        closesAt: '2026-12-18T21:00:00.000Z',
        sessionDate: '2026-12-18',
        simulated: false,
        ...overrides
    };
}

export function marketOverview(overrides: Partial<MarketOverview> = {}): MarketOverview {
    return {
        gainers: [],
        losers: [],
        mostActive: [],
        sectors: [],
        total: 0,
        asOf: '2026-12-18T15:00:00.000Z',
        ...overrides
    };
}

export function stockDetail(summary: StockSummary): StockDetail {
    const { sparkline, marketCap, volume, ...shared } = summary;
    return {
        ...shared,
        about: { en: `About ${summary.name}`, ar: `عن ${summary.name}` },
        stats: {
            dayLow: Math.min(...sparkline),
            dayHigh: Math.max(...sparkline),
            yearLow: summary.previousClose - 1_000,
            yearHigh: summary.price + 1_000,
            marketCap,
            volume
        }
    };
}
