import type { MarketOverview, StockSort, StockSummary } from '@trading/core';
import type { MessageKey } from '@trading/translations';

export const MOVER_LISTS = ['gainers', 'losers', 'mostActive'] as const;
export type MoverList = (typeof MOVER_LISTS)[number];

export const MOVER_LABELS: Record<MoverList, MessageKey> = {
    gainers: 'discover.gainers',
    losers: 'discover.losers',
    mostActive: 'discover.mostActive'
};

export const MOVER_SORTS: Record<MoverList, StockSort> = {
    gainers: 'gain',
    losers: 'drop',
    mostActive: 'active'
};

export const MOVER_EMPTY_LABELS: Record<MoverList, MessageKey> = {
    gainers: 'discover.noGainers',
    losers: 'discover.noLosers',
    mostActive: 'list.none'
};

export const MAX_SUGGESTIONS = 5;

export function suggestedStocks(overview: MarketOverview | undefined): readonly StockSummary[] {
    return overview?.mostActive.slice(0, MAX_SUGGESTIONS) ?? [];
}

export const MAX_STARTERS_WHEN_FOLLOWING = 3;

export function starterStocks(
    overview: MarketOverview | undefined,
    followed: readonly string[]
): readonly StockSummary[] {
    const limit = followed.length === 0 ? MAX_SUGGESTIONS : MAX_STARTERS_WHEN_FOLLOWING;
    return (overview?.mostActive ?? [])
        .filter((stock) => !followed.includes(stock.symbol))
        .slice(0, limit);
}
