import type { StockSort } from '@trading/core';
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

const EMPTY_LABELS: Record<MoverList, { open: MessageKey; closed: MessageKey }> = {
    gainers: { open: 'discover.noGainers', closed: 'discover.gainersAtClose' },
    losers: { open: 'discover.noLosers', closed: 'discover.losersAtClose' },
    mostActive: { open: 'list.none', closed: 'list.none' }
};

export function moverEmptyLabel(list: MoverList, marketClosed: boolean): MessageKey {
    return EMPTY_LABELS[list][marketClosed ? 'closed' : 'open'];
}
