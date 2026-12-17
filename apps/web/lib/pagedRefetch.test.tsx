import { describe, expect, it } from 'vitest';
import { stock, stockPage } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import {
    MAX_REFETCH_PAGES,
    isDeeplyPaged,
    refetchablePages,
    useRefetchOnResync
} from '@trading/core/react';

const paged = (count: number) => ({
    pages: Array.from({ length: count }, () => stockPage([stock({ symbol: 'AAPL' })])),
    pageParams: Array.from({ length: count }, (_, index) => (index ? `order:${index}` : undefined))
});

function Resync() {
    useRefetchOnResync();
    return null;
}

describe('paged refetch budget', () => {
    it('treats a list as deep only past the budget', () => {
        expect(isDeeplyPaged({ state: { data: paged(MAX_REFETCH_PAGES) } })).toBe(false);
        expect(isDeeplyPaged({ state: { data: paged(MAX_REFETCH_PAGES + 1) } })).toBe(true);
        expect(isDeeplyPaged({ state: { data: [stock({ symbol: 'AAPL' })] } })).toBe(false);
        expect(isDeeplyPaged({ state: { data: undefined } })).toBe(false);
    });

    it('keeps the first pages within the budget, with their cursors', () => {
        const kept = refetchablePages(paged(MAX_REFETCH_PAGES + 6));

        expect(kept?.pages).toHaveLength(MAX_REFETCH_PAGES);
        expect(kept?.pageParams).toEqual([undefined, 'order:1', 'order:2', 'order:3']);
        expect(refetchablePages(undefined)).toBeUndefined();
    });

    it('refreshes shallow queries after a reconnect and leaves a deep list alone', () => {
        const { queryClient, resync } = renderWithMarket(<Resync />);
        queryClient.setQueryData(['stocks', 'list', 'shallow'], paged(2));
        queryClient.setQueryData(['stocks', 'list', 'deep'], paged(100));
        queryClient.setQueryData(['portfolio'], { holdings: [] });

        resync();

        const invalidated = (key: string[]) => queryClient.getQueryState(key)?.isInvalidated;
        expect(invalidated(['stocks', 'list', 'shallow'])).toBe(true);
        expect(invalidated(['portfolio'])).toBe(true);
        expect(invalidated(['stocks', 'list', 'deep'])).toBe(false);
    });
});
