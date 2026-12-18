import { useRefetchOnResync } from '@trading/core/react';
import { describe, expect, it } from 'vitest';
import { stock, stockPage } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';

const paged = (count: number) => ({
    pages: Array.from({ length: count }, () => stockPage([stock({ symbol: 'AAPL' })])),
    pageParams: Array.from({ length: count }, (_, index) => (index ? `order:${index}` : undefined))
});

function Resync() {
    useRefetchOnResync();
    return null;
}

describe('refetching after the feed reconnects', () => {
    it('refreshes shallow queries and leaves a deeply scrolled list alone', () => {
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
