import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { marketOverview, marketStatus, stock, stockPage } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { MarketsDiscovery } from './MarketsDiscovery';

const apple = stock({ symbol: 'AAPL', name: 'Apple' });
const nvidia = stock({ symbol: 'NVDA', name: 'Nvidia' });
const tesla = stock({ symbol: 'TSLA', name: 'Tesla' });
const watched = ['A', 'B', 'C', 'D', 'E', 'F'].map((symbol) => stock({ symbol }));

function viewport(desktop: boolean) {
    vi.stubGlobal('matchMedia', () => ({
        matches: desktop,
        addEventListener: () => undefined,
        removeEventListener: () => undefined
    }));
}

beforeEach(() => viewport(false));
afterEach(() => vi.unstubAllGlobals());

const overview = marketOverview({
    gainers: [apple, nvidia],
    mostActive: [tesla],
    sectors: [
        { id: 'technology', count: 1_204 },
        { id: 'energy', count: 96 }
    ],
    total: 5_012
});

function respond(path: string) {
    if (path === '/api/markets/overview') return overview;
    if (path.includes('symbols=')) return stockPage(watched);
    return undefined;
}

const section = (name: string) => screen.findByRole('region', { name });
const rowNames = (list: HTMLElement) =>
    within(list)
        .getAllByRole('listitem')
        .map((row) => within(row).getByRole('link').textContent);

describe('MarketsDiscovery', () => {
    it('ranks the top movers three ways and links the title to the matching full list', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketsDiscovery />, { respond });
        const movers = await section('Top movers');
        const title = within(movers).getByRole('link', { name: 'Top movers' });

        expect(rowNames(within(movers).getByRole('list', { name: 'Gainers' }))).toEqual([
            'Apple',
            'Nvidia'
        ]);
        expect(title).toHaveAttribute('href', '/markets/all?sort=gain');

        await user.click(within(movers).getByRole('button', { name: 'Most active' }));

        expect(rowNames(within(movers).getByRole('list', { name: 'Most active' }))).toEqual([
            'Tesla'
        ]);
        expect(title).toHaveAttribute('href', '/markets/all?sort=active');
    });

    it('says so when nothing is falling instead of showing an empty card', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketsDiscovery />, { respond });
        const movers = await section('Top movers');

        await user.click(within(movers).getByRole('button', { name: 'Losers' }));

        expect(within(movers).queryByRole('listitem')).not.toBeInTheDocument();
        expect(within(movers).getByText('No stock is down right now.')).toBeInTheDocument();
    });

    it('lays every ranking out side by side on a desktop screen', async () => {
        viewport(true);
        renderWithMarket(<MarketsDiscovery />, { respond });
        const movers = await section('Top movers');

        expect(rowNames(within(movers).getByRole('list', { name: 'Gainers' }))).toEqual([
            'Apple',
            'Nvidia'
        ]);
        expect(rowNames(within(movers).getByRole('list', { name: 'Most active' }))).toEqual([
            'Tesla'
        ]);
        expect(within(movers).getByText('No stock is down right now.')).toBeInTheDocument();
    });

    it('words an empty ranking as the last session once the market has closed', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketsDiscovery />, {
            respond,
            market: marketStatus({ status: 'closed' })
        });
        const movers = await section('Top movers');

        await user.click(within(movers).getByRole('button', { name: 'Losers' }));

        expect(
            within(movers).getByText('No stock finished down in the last session.')
        ).toBeInTheDocument();
    });

    it('offers every sector with its size, and the whole market with its total', async () => {
        renderWithMarket(<MarketsDiscovery />, { respond });
        const sectors = await section('Sectors');

        expect(within(sectors).getByRole('link', { name: 'Technology 1,204' })).toHaveAttribute(
            'href',
            '/markets/all?sector=technology'
        );
        expect(within(sectors).getByRole('link', { name: 'Energy 96' })).toHaveAttribute(
            'href',
            '/markets/all?sector=energy'
        );
        expect(screen.getByRole('link', { name: 'All stocks · 5,012' })).toHaveAttribute(
            'href',
            '/markets/all'
        );
    });

    it('opens an empty watchlist with a hint and stocks to follow, and holds them still once one is starred', async () => {
        const user = userEvent.setup();
        const { client } = renderWithMarket(<MarketsDiscovery />, { respond });
        const watchlist = await section('Watchlist');

        expect(within(watchlist).getByRole('link', { name: 'Watchlist' })).toHaveAttribute(
            'href',
            '/markets/all?view=watchlist'
        );
        expect(
            within(watchlist).getByText('Tap the star on any stock to follow it here.')
        ).toBeInTheDocument();
        const suggested = await within(watchlist).findByRole('list', {
            name: 'Most traded today, to start with'
        });
        expect(rowNames(suggested)).toEqual(['Tesla']);

        await user.click(within(suggested).getByRole('button', { name: 'Add Tesla to watchlist' }));

        expect(client.watchlist.getSnapshot()).toEqual(['TSLA']);
        expect(rowNames(suggested)).toEqual(['Tesla']);
        expect(
            within(suggested).getByRole('button', { name: 'Remove Tesla from watchlist' })
        ).toBeInTheDocument();
    });

    it('previews the first five starred stocks and links to the rest', async () => {
        renderWithMarket(<MarketsDiscovery watchlistSize={6} />, {
            respond,
            watchlist: watched.map((item) => item.symbol)
        });
        const watchlist = await section('Watchlist');

        expect(within(watchlist).getByLabelText('Loading stocks').children).toHaveLength(5);
        expect(screen.queryByText('Most traded today, to start with')).not.toBeInTheDocument();

        await within(watchlist).findAllByRole('listitem');
        expect(rowNames(watchlist)).toEqual(['A', 'B', 'C', 'D', 'E']);
        expect(screen.queryByText('Most traded today, to start with')).not.toBeInTheDocument();
        expect(within(watchlist).getByRole('link', { name: 'Watchlist' })).toHaveAttribute(
            'href',
            '/markets/all?view=watchlist'
        );
    });

    it('offers a retry when the overview cannot be loaded', async () => {
        renderWithMarket(<MarketsDiscovery />);

        expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load prices.");
        expect(screen.queryByRole('region', { name: 'Sectors' })).not.toBeInTheDocument();
    });
});
