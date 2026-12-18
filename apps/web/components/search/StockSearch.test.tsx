import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stock, stockPage } from '@/test/fixtures';
import { router } from '@/test/navigation';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StockSearch } from './StockSearch';

const ranked = [
    stock({ symbol: 'APP', name: 'AppLovin', price: 30_000 }),
    stock({ symbol: 'APPF', name: 'AppFolio' }),
    stock({ symbol: 'AAPL', name: 'Apple' })
];
const letter = (index: number) => String.fromCharCode(65 + index);
const TYPEAHEAD = '&limit=20&paged=0';
const many = Array.from({ length: 30 }, (_, index) =>
    stock({ symbol: `M${letter(Math.floor(index / 26))}${letter(index % 26)}` })
);

function respond(path: string) {
    const query = new URL(path, 'http://test').searchParams;
    const symbols = query.get('symbols')?.split(',');
    if (symbols) return stockPage(ranked.filter((item) => symbols.includes(item.symbol)));
    if (query.get('q') === 'app') return stockPage(ranked);
    if (query.get('q') === 'm') {
        return stockPage(many.slice(0, Number(query.get('limit'))), { total: 37 });
    }
    if (query.get('q') === 'zzz') return stockPage([]);
    if (query.get('q') === 'aple') return stockPage([], { suggestion: 'app' });
    return undefined;
}

const field = () => screen.getByRole('combobox', { name: 'Search stocks' });
const options = () => screen.queryAllByRole('option');

describe('StockSearch', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('stays closed on focus when nothing was opened before, and does not focus itself', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });
        expect(field()).not.toHaveFocus();

        await user.click(field());

        expect(field()).toHaveAttribute('aria-expanded', 'false');
        expect(options()).toHaveLength(0);
    });

    it('offers the recently opened stocks on focus, newest first, and clears them', async () => {
        const user = userEvent.setup();
        const { client } = renderWithMarket(<StockSearch />, {
            respond,
            recent: ['AAPL', 'APP']
        });
        await act(() => client.recentSearches.hydrate());

        await user.click(field());

        const recent = await screen.findByRole('listbox', { name: 'Recent' });
        expect(within(recent).getAllByRole('option')).toHaveLength(2);
        expect(options()[0]).toHaveTextContent('AAPL');
        expect(options()[1]).toHaveTextContent('APP');

        await user.click(screen.getByRole('button', { name: 'Clear' }));

        expect(client.recentSearches.getSnapshot()).toEqual([]);
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(field()).toHaveFocus();
    });

    it('asks the server only after typing pauses for 200 ms and keeps its ranking', async () => {
        vi.useFakeTimers();
        const { requests } = renderWithMarket(<StockSearch />, { respond });

        fireEvent.change(field(), { target: { value: 'ap' } });
        await act(() => vi.advanceTimersByTimeAsync(150));
        fireEvent.change(field(), { target: { value: 'app' } });
        await act(() => vi.advanceTimersByTimeAsync(199));
        expect(requests).toEqual([]);

        await act(() => vi.advanceTimersByTimeAsync(1));
        await act(() => vi.advanceTimersByTimeAsync(0));

        expect(requests).toEqual([`/api/stocks?q=app${TYPEAHEAD}`]);
        expect(options().map((option) => option.getAttribute('href'))).toEqual([
            '/stocks/APP',
            '/stocks/APPF',
            '/stocks/AAPL'
        ]);
        expect(options()[0]).toHaveTextContent('APP');
        expect(options()[0]).toHaveTextContent('AppLovin');
        expect(options()[0]).toHaveTextContent('$300.00');
        expect(screen.queryByRole('link', { name: /Show all/ })).not.toBeInTheDocument();
    });

    it('asks for only the twenty results it shows and links to all of them', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });

        await user.type(field(), 'm');

        expect(await screen.findByRole('link', { name: 'Show all 37 results' })).toHaveAttribute(
            'href',
            '/markets/all?q=m'
        );
        expect(options()).toHaveLength(20);
    });

    it('moves through results with the arrow keys and opens the active one with Enter', async () => {
        const user = userEvent.setup();
        const { client } = renderWithMarket(<StockSearch />, { respond });

        await user.type(field(), 'app');
        await screen.findAllByRole('option');
        await user.keyboard('{ArrowDown}{ArrowDown}');

        expect(options()[1]).toHaveAttribute('aria-selected', 'true');
        expect(field()).toHaveAttribute('aria-activedescendant', options()[1]!.id);
        expect(field()).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
        expect(field()).toHaveFocus();

        await user.keyboard('{ArrowUp}{ArrowUp}');
        expect(options()[2]).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{Enter}');

        expect(router.push).toHaveBeenCalledWith('/stocks/AAPL');
        expect(client.recentSearches.getSnapshot()).toEqual(['AAPL']);
    });

    it('opens the full result list on Enter when no result is active', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });

        await user.type(field(), 'app{Enter}');

        expect(router.push).toHaveBeenCalledWith('/markets/all?q=app');
    });

    it('closes on Escape, keeps the text and the focus, and reopens on the next key', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });
        await user.type(field(), 'app');
        await screen.findAllByRole('option');

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(field()).toHaveAttribute('aria-expanded', 'false');
        expect(field()).toHaveValue('app');
        expect(field()).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(options()[0]).toHaveAttribute('aria-selected', 'true');
    });

    it('remembers a result that is opened with a click', async () => {
        const user = userEvent.setup();
        const { client } = renderWithMarket(<StockSearch />, { respond });
        await user.type(field(), 'app');

        await user.click(await screen.findByRole('option', { name: /AppFolio/ }));

        expect(client.recentSearches.getSnapshot()).toEqual(['APPF']);
    });

    it('says what did not match and suggests the ticker', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });

        await user.type(field(), 'zzz');

        expect(await screen.findByText('Nothing matches "zzz".')).toBeInTheDocument();
        expect(screen.getByText('Check the spelling or try the ticker.')).toBeInTheDocument();
        expect(options()).toHaveLength(0);
    });

    it('admits a failed search and retries it', async () => {
        const user = userEvent.setup();
        let online = false;
        const { requests } = renderWithMarket(<StockSearch />, {
            respond: (path) => (online ? respond(path) : undefined)
        });

        await user.type(field(), 'app');
        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't search. Try again.");

        online = true;
        await user.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findAllByRole('option')).toHaveLength(3);
        expect(requests).toEqual([
            `/api/stocks?q=app${TYPEAHEAD}`,
            `/api/stocks?q=app${TYPEAHEAD}`
        ]);
    });

    it('ignores Enter while an input method is still composing', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });
        await user.type(field(), 'app');
        await screen.findAllByRole('option');

        fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
        expect(router.push).not.toHaveBeenCalled();

        fireEvent.keyDown(field(), { key: 'Enter' });
        expect(router.push).toHaveBeenCalledWith('/markets/all?q=app');
    });

    it('never lets a slow answer to an earlier query replace a newer one', async () => {
        const user = userEvent.setup();
        let answerFirst: ((page: unknown) => void) | undefined;
        renderWithMarket(<StockSearch />, {
            respond: (path) =>
                path.includes('q=m&')
                    ? new Promise((resolve) => {
                          answerFirst = resolve;
                      })
                    : respond(path)
        });

        await user.type(field(), 'm');
        await waitFor(() => expect(answerFirst).toBeDefined());
        await user.clear(field());
        await user.type(field(), 'app');
        expect(await screen.findAllByRole('option')).toHaveLength(3);

        await act(async () => answerFirst?.(stockPage(many.slice(0, 20), { total: 37 })));

        expect(options().map((option) => option.getAttribute('href'))).toEqual([
            '/stocks/APP',
            '/stocks/APPF',
            '/stocks/AAPL'
        ]);
        expect(screen.queryByRole('link', { name: /Show all/ })).not.toBeInTheDocument();
    });

    it('offers the nearest name for a misspelling and searches it when chosen', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StockSearch />, { respond });
        await user.type(field(), 'aple');

        await user.click(await screen.findByRole('button', { name: 'Did you mean app?' }));

        expect(field()).toHaveValue('app');
        expect(field()).toHaveFocus();
        expect(await screen.findAllByRole('option')).toHaveLength(3);
    });
});
