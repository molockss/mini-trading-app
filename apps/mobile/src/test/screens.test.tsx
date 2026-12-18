import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomeScreen from '@/app/(tabs)/index';
import MarketsScreen from '@/app/(tabs)/markets';
import SettingsScreen from '@/app/settings';
import { setNewInvestor } from '@/lib/newInvestor';
import { marketOverview, marketStatus, stock, stockPage } from './fixtures';
import { renderWithMarket } from './renderWithMarket';

const apple = stock({ symbol: 'AAPL', name: 'Apple', price: 20_000, previousClose: 19_000 });
const nvidia = stock({ symbol: 'NVDA', name: 'NVIDIA', price: 10_000, previousClose: 10_500 });
const netflix = stock({ symbol: 'NFLX', name: 'Netflix' });
const uber = stock({ symbol: 'UBER', name: 'Uber Technologies' });

const holdings = [
    { symbol: 'AAPL', quantity: 2_000_000, averageCost: 15_000 },
    { symbol: 'NVDA', quantity: 1_000_000, averageCost: 12_000 }
];

function respond(path: string) {
    if (path === '/api/portfolio') return { holdings };
    if (path === '/api/market') return marketStatus();
    if (path === '/api/markets/overview') return marketOverview({ mostActive: [netflix] });
    if (path === '/api/stocks?symbols=AAPL,NVDA') return stockPage([apple, nvidia]);
    if (path === '/api/stocks?symbols=NVDA') return stockPage([nvidia]);
    if (path.startsWith('/api/stocks?q=ubr')) return stockPage([], { suggestion: 'Uber' });
    if (path.startsWith('/api/stocks?q=ub')) return stockPage([uber]);
    if (path.startsWith('/api/stocks?q=Uber')) return stockPage([uber]);
    return undefined;
}

describe('Home', () => {
    it('shows the balance and one row per holding', async () => {
        renderWithMarket(<HomeScreen />, { respond });

        expect(await screen.findByText('$500.00')).toBeTruthy();
        expect(screen.getByText('Holdings')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Apple, 2 shares, $400.00' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'NVIDIA, 1 share, $100.00' })).toBeTruthy();
    });

    it('is emptied by the new investor switch in Settings', async () => {
        renderWithMarket(
            <>
                <SettingsScreen />
                <HomeScreen />
            </>,
            { respond }
        );
        await screen.findByText('Holdings');

        fireEvent.click(screen.getByRole('switch', { name: 'Show Home as a new investor' }));

        expect(await screen.findByText('Nothing invested yet')).toBeTruthy();
        expect(screen.getByText('$0.00')).toBeTruthy();
        expect(screen.queryByText('Holdings')).toBeNull();
        expect(await screen.findByRole('link', { name: /^Netflix, NFLX/ })).toBeTruthy();

        act(() => setNewInvestor(false));
    });
});

describe('Markets search', () => {
    it('offers recent searches first, then results for what is typed', async () => {
        renderWithMarket(<MarketsScreen />, { respond, recent: ['NVDA'] });
        const field = screen.getByRole('textbox');

        fireEvent.focus(field);
        expect(await screen.findByText('Recent')).toBeTruthy();
        expect(await screen.findByRole('link', { name: /^NVIDIA, NVDA/ })).toBeTruthy();

        fireEvent.change(field, { target: { value: 'ub' } });

        expect(await screen.findByRole('link', { name: /^Uber Technologies, UBER/ })).toBeTruthy();
        expect(screen.queryByText('Recent')).toBeNull();
    });

    it('offers the nearest name when nothing matches, and searches for it on tap', async () => {
        renderWithMarket(<MarketsScreen />, { respond });
        const field = screen.getByRole<HTMLInputElement>('textbox');

        fireEvent.change(field, { target: { value: 'ubr' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Did you mean Uber?' }));

        expect(field.value).toBe('Uber');
        expect(await screen.findByRole('link', { name: /^Uber Technologies, UBER/ })).toBeTruthy();
    });

    it('keeps the plain empty state when the server has no suggestion', async () => {
        renderWithMarket(<MarketsScreen />, {
            respond: (path) => (path.startsWith('/api/stocks?q=zz') ? stockPage([]) : respond(path))
        });

        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'zz' } });

        expect(await screen.findByText('Check the spelling or try the ticker.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /^Did you mean/ })).toBeNull();
    });
});
