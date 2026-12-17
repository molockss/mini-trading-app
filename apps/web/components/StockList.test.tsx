import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StockList } from './StockList';

const navigation = vi.hoisted(() => ({ search: '' }));

vi.mock('next/navigation', () => ({
    useSearchParams: () => new URLSearchParams(navigation.search)
}));

const stocks = [
    stock({ symbol: 'AAPL', name: 'Apple' }),
    stock({ symbol: 'MSFT', name: 'Microsoft' }),
    stock({ symbol: 'NVDA', name: 'Nvidia' })
];

const rowNames = () =>
    screen.getAllByRole('listitem').map((row) => within(row).getByRole('link').textContent);

describe('StockList', () => {
    beforeEach(() => {
        navigation.search = '';
    });

    it('shows only starred stocks in the watchlist view, skipping unknown and duplicate symbols', async () => {
        navigation.search = 'view=watchlist';
        renderWithMarket(<StockList stocks={stocks} />, {
            watchlist: ['MSFT', 'ZZZZ', 'MSFT', 'AAPL']
        });

        expect(await screen.findAllByRole('listitem')).toHaveLength(2);
        expect(rowNames()).toEqual(['Microsoft', 'Apple']);
        expect(screen.getByRole('button', { name: /^Watchlist/ })).toHaveTextContent(
            /^Watchlist\s*2$/
        );
    });

    it('filters by company name or by ticker', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockList stocks={stocks} />);
        const search = screen.getByRole('searchbox', { name: 'Search stocks' });
        expect(rowNames()).toEqual(['Apple', 'Microsoft', 'Nvidia']);

        await user.type(search, 'micro');
        expect(rowNames()).toEqual(['Microsoft']);

        await user.clear(search);
        await user.type(search, 'aapl');
        expect(rowNames()).toEqual(['Apple']);
    });

    it('shows the no-match state and restores the list when the search is cleared', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockList stocks={stocks} />);

        await user.type(screen.getByRole('searchbox', { name: 'Search stocks' }), 'zzz');

        expect(screen.getByRole('heading', { name: 'No matches' })).toBeInTheDocument();
        expect(screen.getByText('Nothing matches "zzz".')).toBeInTheDocument();
        expect(screen.queryAllByRole('listitem')).toHaveLength(0);

        await user.click(screen.getByRole('button', { name: 'Clear search' }));
        expect(rowNames()).toEqual(['Apple', 'Microsoft', 'Nvidia']);
    });
});
