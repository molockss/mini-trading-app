import type { Translate } from '@trading/translations';

const wholeNumber = new Intl.NumberFormat('en-US');

export function formatCount(count: number): string {
    return wholeNumber.format(count);
}

export function listCountLabel(
    matches: number,
    marketTotal: number | undefined,
    t: Translate
): string {
    if (marketTotal === undefined) return t('list.count', { count: formatCount(matches) });
    return t('list.countFiltered', {
        shown: formatCount(matches),
        total: formatCount(marketTotal)
    });
}

export function listEndLabel(count: number, t: Translate): string {
    return t('list.end', { count: formatCount(count) });
}

const ROW_PADDING = 24;
const ROW_TEXT_HEIGHT = 44;

export function stockRowHeight(fontScale: number): number {
    return Math.ceil(ROW_PADDING + ROW_TEXT_HEIGHT * fontScale);
}
