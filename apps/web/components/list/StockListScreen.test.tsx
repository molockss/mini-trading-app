import { focusManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import type { StockPage } from '@trading/core';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { marketOverview, marketStatus, stock, stockPage } from '@/test/fixtures';
import { visit } from '@/test/navigation';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StockListScreen } from './StockListScreen';

const stocks = [
    stock({ symbol: 'AAPL', name: 'Apple' }),
    stock({ symbol: 'MSFT', name: 'Microsoft' }),
    stock({ symbol: 'NVDA', name: 'Nvidia' })
];
const tesla = stock({ symbol: 'TSLA', name: 'Tesla' });
const MARKET_SIZE = 5_000;
const market = marketStatus();

const queryOf = (path: string) => new URL(path, 'http://test').searchParams;

function respond(path: string) {
    const query = queryOf(path);
    const symbols = query.get('symbols')?.split(',');
    if (path === '/api/markets/overview') return marketOverview({ mostActive: [tesla] });
    if (symbols) return stockPage(stocks.filter((item) => symbols.includes(item.symbol)));
    if (query.get('q') === 'zzz') return stockPage([]);
    if (query.get('q') === 'aple') return stockPage([], { suggestion: 'Apple' });
    return stockPage(stocks, { total: MARKET_SIZE, nextCursor: null });
}

const rowNames = () =>
    screen.queryAllByRole('listitem').map((row) => within(row).getByRole('link').textContent);
const title = () => screen.getByRole('heading', { level: 1 });

describe('StockListScreen', () => {
    it('lists the whole market by market cap when the URL names no preset', async () => {
        visit('/markets/all');
        const { requests } = renderWithMarket(<StockListScreen />, { respond, market });

        expect(await screen.findByText('5,000 stocks')).toBeInTheDocument();
        expect(title()).toHaveTextContent('All stocks');
        expect(requests).toEqual(['/api/stocks?sort=marketCap']);
        expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('marketCap');
        expect(screen.getByRole('link', { name: 'Markets' })).toHaveAttribute('href', '/markets');
    });

    it('takes the sector and the sort from the URL', async () => {
        visit('/markets/all?sector=energy&sort=drop');
        const { requests } = renderWithMarket(<StockListScreen />, { respond, market });

        expect(await screen.findByRole('region', { name: 'Energy' })).toBeInTheDocument();
        expect(title()).toHaveTextContent('Energy');
        expect(requests).toEqual(['/api/stocks?sort=drop&sector=energy']);
        expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('drop');
    });

    it('writes a chosen sort to the URL and asks the server for that order', async () => {
        visit('/markets/all?sector=energy');
        const user = userEvent.setup();
        const { requests } = renderWithMarket(<StockListScreen />, { respond, market });
        await screen.findByText('5,000 stocks');

        await user.selectOptions(screen.getByRole('combobox', { name: 'Sort' }), 'Biggest gain');
        expect(window.location.search).toBe('?sector=energy&sort=gain');

        expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('gain');
        expect(requests).toContain('/api/stocks?sort=gain&sector=energy');

        await user.selectOptions(screen.getByRole('combobox', { name: 'Sort' }), 'Market cap');
        expect(window.location.search).toBe('?sector=energy');
    });

    it('sorts by the change, market cap and volume column headers', async () => {
        visit('/markets/all?sector=energy');
        const user = userEvent.setup();
        const { requests } = renderWithMarket(<StockListScreen />, { respond, market });
        await screen.findByText('5,000 stocks');

        expect(
            screen.getByRole('button', { name: 'Market cap, sorted highest first' })
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Change' }));
        expect(window.location.search).toBe('?sector=energy&sort=gain');
        expect(requests).toContain('/api/stocks?sort=gain&sector=energy');

        await user.click(screen.getByRole('button', { name: 'Change, sorted highest first' }));
        expect(window.location.search).toBe('?sector=energy&sort=drop');
        expect(
            screen.getByRole('button', { name: 'Change, sorted lowest first' })
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Volume' }));
        expect(window.location.search).toBe('?sector=energy&sort=active');
        expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('active');

        await user.click(screen.getByRole('button', { name: 'Market cap' }));
        expect(window.location.search).toBe('?sector=energy');
    });

    it('titles a search with its text, keeps the server ranking and offers no sort', async () => {
        visit('/markets/all?q=app');
        const { requests } = renderWithMarket(<StockListScreen />, { respond, market });

        expect(await screen.findByRole('region', { name: 'app' })).toBeInTheDocument();
        expect(title()).toHaveTextContent('app');
        expect(requests).toEqual(['/api/stocks?q=app']);
        expect(screen.queryByRole('combobox', { name: 'Sort' })).not.toBeInTheDocument();
        await screen.findAllByRole('listitem');
        expect(screen.queryByRole('button', { name: /^Change/ })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'What is market cap?' })).toBeInTheDocument();
    });

    it('explains a search that matches nothing', async () => {
        visit('/markets/all?q=zzz');
        renderWithMarket(<StockListScreen />, { respond, market });

        expect(
            await screen.findByRole('heading', { name: 'Nothing matches "zzz".' })
        ).toBeInTheDocument();
        expect(screen.getByText('Check the spelling or try the ticker.')).toBeInTheDocument();
    });

    it('offers the nearest name when a search is a misspelling', async () => {
        visit('/markets/all?q=aple');
        renderWithMarket(<StockListScreen />, { respond, market });

        expect(await screen.findByRole('link', { name: 'Did you mean Apple?' })).toHaveAttribute(
            'href',
            '/markets/all?q=Apple'
        );
    });

    it('names the end only once every page is loaded', async () => {
        visit('/markets/all');
        let sendLastPage: (page: StockPage) => void = () => undefined;
        const lastPage = new Promise<StockPage>((resolve) => {
            sendLastPage = resolve;
        });
        renderWithMarket(<StockListScreen />, {
            market,
            respond: (path) =>
                queryOf(path).get('cursor') === 'order:3'
                    ? lastPage
                    : stockPage(stocks, { total: 4, nextCursor: 'order:3' })
        });

        expect(await screen.findByText('4 stocks')).toBeInTheDocument();
        expect(screen.queryByText('All 4 stocks shown')).not.toBeInTheDocument();
        expect(await screen.findByLabelText('Loading more stocks')).toBeInTheDocument();

        sendLastPage(stockPage([tesla], { total: 4 }));
        expect(await screen.findByText('All 4 stocks shown')).toBeInTheDocument();
        expect(rowNames()).toEqual(['Apple', 'Microsoft', 'Nvidia', 'Tesla']);
        expect(screen.queryByLabelText('Loading more stocks')).not.toBeInTheDocument();
    });

    it('renders only the rows near the viewport and tells assistive tech the full size', async () => {
        visit('/markets/all');
        const many = Array.from({ length: 50 }, (_, index) =>
            stock({ symbol: `S${String.fromCharCode(65 + (index % 26))}${index < 26 ? 'A' : 'B'}` })
        );
        renderWithMarket(<StockListScreen />, {
            market,
            respond: () => stockPage(many, { total: MARKET_SIZE })
        });

        const rows = await screen.findAllByRole('listitem');
        expect(rows.length).toBeLessThan(25);
        expect(rows[0]).toHaveAttribute('aria-setsize', String(MARKET_SIZE));
        expect(rows[0]).toHaveAttribute('aria-posinset', '1');
    });

    it('starts the order again when the server has forgotten the cursor, without an error', async () => {
        visit('/markets/all');
        let restarted = false;
        const { requests } = renderWithMarket(<StockListScreen />, {
            market,
            respond: (path) => {
                const cursor = queryOf(path).get('cursor');
                if (cursor === 'old:3') {
                    restarted = true;
                    return new Response('{}', { status: 400 });
                }
                if (cursor === 'new:3') return stockPage([tesla], { total: 4 });
                return stockPage(stocks, {
                    total: 4,
                    nextCursor: restarted ? 'new:3' : 'old:3'
                });
            }
        });

        expect(await screen.findByText('All 4 stocks shown')).toBeInTheDocument();
        expect(rowNames()).toEqual(['Apple', 'Microsoft', 'Nvidia', 'Tesla']);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(requests).toEqual([
            '/api/stocks?sort=marketCap',
            '/api/stocks?sort=marketCap&cursor=old%3A3',
            '/api/stocks?sort=marketCap',
            '/api/stocks?sort=marketCap&cursor=new%3A3'
        ]);
    });

    it('rebuilds only the first pages of a deep list whose cursor expired, then carries on', async () => {
        visit('/markets/all');
        const deep = Array.from({ length: 8 }, (_, index) =>
            stock({ symbol: `S${String.fromCharCode(65 + index)}` })
        );
        let order = 'old';
        const { requests } = renderWithMarket(<StockListScreen />, {
            market,
            respond: (path) => {
                const [id, offset = '0'] = queryOf(path).get('cursor')?.split(':') ?? [order];
                if (id === 'old' && offset === '6') order = 'new';
                if (id !== order) return new Response('{}', { status: 400 });
                const start = Number(offset);
                return stockPage(deep.slice(start, start + 1), {
                    total: deep.length,
                    nextCursor: start + 1 < deep.length ? `${order}:${start + 1}` : null
                });
            }
        });

        expect(await screen.findByText('All 8 stocks shown')).toBeInTheDocument();
        expect(rowNames()).toEqual(deep.map((item) => item.symbol));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(requests.map((path) => queryOf(path).get('cursor'))).toEqual([
            null,
            'old:1',
            'old:2',
            'old:3',
            'old:4',
            'old:5',
            'old:6',
            null,
            'new:1',
            'new:2',
            'new:3',
            'new:4',
            'new:5',
            'new:6',
            'new:7'
        ]);
    });

    it.each([
        { pages: 3, refetched: 3 },
        { pages: 6, refetched: 0 }
    ])(
        'refetches $refetched of $pages loaded pages when the window regains focus',
        async ({ pages, refetched }) => {
            visit('/markets/all');
            const listed = Array.from({ length: pages }, (_, index) =>
                stock({ symbol: `S${String.fromCharCode(65 + index)}` })
            );
            const { requests, queryClient } = renderWithMarket(<StockListScreen />, {
                market,
                respond: (path) => {
                    const start = Number(queryOf(path).get('cursor') ?? 0);
                    return stockPage(listed.slice(start, start + 1), {
                        total: pages,
                        nextCursor: start + 1 < pages ? String(start + 1) : null
                    });
                }
            });
            await screen.findByText(`All ${pages} stocks shown`);
            await act(() => queryClient.invalidateQueries({ refetchType: 'none' }));

            act(() => {
                focusManager.setFocused(false);
                focusManager.setFocused(true);
            });

            await waitFor(() => expect(queryClient.isFetching()).toBe(0));
            expect(requests.filter((path) => path.startsWith('/api/stocks'))).toHaveLength(
                pages + refetched
            );
        }
    );

    it('offers a retry when the list cannot be loaded', async () => {
        visit('/markets/all');
        renderWithMarket(<StockListScreen />, { market });

        expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load prices.");
        expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    it('shows only starred stocks in the watchlist view, skipping unknown and duplicate symbols', async () => {
        visit('/markets/all?view=watchlist');
        const { requests } = renderWithMarket(<StockListScreen />, {
            market,
            watchlist: ['MSFT', 'ZZZZ', 'MSFT', 'AAPL'],
            respond
        });

        expect(await screen.findAllByRole('listitem')).toHaveLength(2);
        expect(rowNames()).toEqual(['Microsoft', 'Apple']);
        expect(title()).toHaveTextContent('Watchlist');
        expect(requests).toContain('/api/stocks?symbols=AAPL,MSFT,ZZZZ');
        expect(screen.getByText('2 stocks')).toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'Sort' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Volume/ })).not.toBeInTheDocument();
    });

    it('suggests the most active stocks to an empty watchlist and keeps them in place once one is followed', async () => {
        visit('/markets/all?view=watchlist');
        const user = userEvent.setup();
        const { client } = renderWithMarket(<StockListScreen />, {
            market,
            respond: (path) => (path.includes('symbols=TSLA') ? stockPage([tesla]) : respond(path))
        });

        expect(
            await screen.findByRole('heading', { name: 'Your watchlist is empty' })
        ).toBeInTheDocument();
        const suggested = await screen.findByRole('list', {
            name: 'Most traded today, to start with'
        });
        expect(within(suggested).getByRole('link', { name: /^Tesla/ })).toBeInTheDocument();

        await user.click(within(suggested).getByRole('button', { name: 'Add Tesla to watchlist' }));

        expect(client.watchlist.getSnapshot()).toEqual(['TSLA']);
        expect(await screen.findByText('1 stocks')).toBeInTheDocument();
        expect(
            screen.getByRole('list', { name: 'Most traded today, to start with' })
        ).toBeInTheDocument();
        expect(
            within(suggested).getByRole('button', { name: 'Remove Tesla from watchlist' })
        ).toBeInTheDocument();
    });
});
