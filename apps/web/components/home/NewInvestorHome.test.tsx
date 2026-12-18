import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { marketOverview, stock, stockPage } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { NewInvestorHome } from './NewInvestorHome';

const active = ['AAPL', 'NVDA', 'GOOGL', 'KO', 'NFLX'].map((symbol) => stock({ symbol }));
const overview = marketOverview({ mostActive: active });

function respond(path: string) {
    if (path === '/api/markets/overview') return overview;
    const symbols = new URLSearchParams(path.split('?')[1]).get('symbols')?.split(',');
    if (symbols) return stockPage(symbols.map((symbol) => stock({ symbol })));
    return undefined;
}

const section = (name: string) => screen.findByRole('region', { name });
const symbols = (list: HTMLElement) =>
    within(list)
        .getAllByRole('listitem')
        .map((row) => within(row).getByRole('link').textContent);

describe('NewInvestorHome', () => {
    it('says nothing is invested and suggests five companies to a watchlist that is empty', async () => {
        renderWithMarket(<NewInvestorHome />, { respond });

        expect(screen.getByText('$0.00')).toBeInTheDocument();
        expect(screen.getByText('≈ AED 0.00')).toBeInTheDocument();
        expect(screen.getByText('Nothing invested yet')).toBeInTheDocument();

        const suggested = await section('Most traded today, to start with');
        expect(symbols(suggested)).toEqual(['AAPL', 'NVDA', 'GOOGL', 'KO', 'NFLX']);
        expect(within(suggested).getByRole('link', { name: 'See all' })).toHaveAttribute(
            'href',
            '/markets'
        );
        expect(
            screen.getByText('Tap a star to follow a company. No money moves.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'You follow' })).not.toBeInTheDocument();
        expect(screen.queryByRole('figure')).not.toBeInTheDocument();
        expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    });

    it('keeps every row where it is when one is starred', async () => {
        const user = userEvent.setup();
        const { client } = renderWithMarket(<NewInvestorHome />, { respond });
        const suggested = await section('Most traded today, to start with');

        await user.click(within(suggested).getByRole('button', { name: 'Add NVDA to watchlist' }));

        expect(client.watchlist.getSnapshot()).toEqual(['NVDA']);
        expect(symbols(suggested)).toEqual(['AAPL', 'NVDA', 'GOOGL', 'KO', 'NFLX']);
        expect(
            within(suggested).getByRole('button', { name: 'Remove NVDA from watchlist' })
        ).toHaveAttribute('aria-pressed', 'true');
    });

    it('lists what is followed first, then three other suggestions without the hint', async () => {
        renderWithMarket(<NewInvestorHome />, { respond, watchlist: ['MSFT', 'NVDA'] });

        const followed = await section('You follow');
        expect(symbols(followed)).toEqual(['MSFT', 'NVDA']);
        expect(within(followed).getByRole('link', { name: 'See all' })).toHaveAttribute(
            'href',
            '/markets/all?view=watchlist'
        );
        expect(symbols(await section('Most traded today, to start with'))).toEqual([
            'AAPL',
            'GOOGL',
            'KO'
        ]);
        expect(
            screen.queryByText('Tap a star to follow a company. No money moves.')
        ).not.toBeInTheDocument();
    });

    it('falls back to the first step when the suggestions cannot be loaded', async () => {
        renderWithMarket(<NewInvestorHome />);

        expect(
            await screen.findByRole('heading', { name: 'Follow one company you already know' })
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Browse companies' })).toHaveAttribute(
            'href',
            '/markets'
        );
        expect(screen.getByText('$0.00')).toBeInTheDocument();
    });
});
