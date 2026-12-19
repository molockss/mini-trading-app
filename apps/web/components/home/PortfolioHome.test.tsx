import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Period } from '@trading/core';
import { describe, expect, it, vi } from 'vitest';
import { SNAPSHOT_TS, marketStatus, stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { PortfolioHome } from './PortfolioHome';

vi.mock('../PriceChart', () => ({
    PriceChart: ({ label, baselineLabel }: { label: string; baselineLabel: string }) => (
        <figure aria-label={label}>{baselineLabel}</figure>
    )
}));

const stocks = [
    stock({ symbol: 'AAPL', name: 'Apple', price: 15_000, previousClose: 14_000 }),
    stock({ symbol: 'MSFT', name: 'Microsoft', price: 40_000, previousClose: 40_000 })
];
const portfolio = {
    holdings: [
        { symbol: 'AAPL', quantity: 2_000_000, averageCost: 10_000 },
        { symbol: 'MSFT', quantity: 1_000_000, averageCost: 30_000 }
    ]
};
const OPENING: Record<string, number> = { AAPL: 13_000, MSFT: 40_000 };
const WEEK_AGO: Record<string, number> = { AAPL: 12_500, MSFT: 37_500 };

function respond(path: string) {
    const [, symbol, period] = path.match(/stocks\/(\w+)\/history\?period=(\w+)/) ?? [];
    if (!symbol || !period) return undefined;
    const first = (period === '1D' ? OPENING : WEEK_AGO)[symbol]!;
    return {
        symbol,
        period: period as Period,
        points: [
            { t: SNAPSHOT_TS - 60_000, p: first },
            { t: SNAPSHOT_TS, p: first }
        ]
    };
}

const home = <PortfolioHome portfolio={portfolio} stocks={stocks} />;

describe('PortfolioHome', () => {
    it('leads with the balance, its dirham value and the change since the previous close', async () => {
        renderWithMarket(home, { respond, market: marketStatus() });

        expect(screen.getByText('$700.00')).toBeInTheDocument();
        expect(screen.getByText('≈ AED 2,570.75')).toBeInTheDocument();
        expect(screen.getAllByText('+20.00 (+2.94%)')).toHaveLength(2);
        expect(screen.getByText('today')).toBeInTheDocument();

        const chart = await screen.findByRole('figure', { name: 'Portfolio value, today' });
        expect(chart).toHaveTextContent('Previous close');
        expect(screen.getAllByText('+20.00 (+2.94%)')).toHaveLength(2);
    });

    it('labels the day change "at close" while the market is shut', () => {
        renderWithMarket(home, { respond, market: marketStatus({ status: 'closed' }) });

        expect(screen.getByText('at close')).toBeInTheDocument();
        expect(screen.queryByText('today')).not.toBeInTheDocument();
    });

    it('moves the balance with a live tick', () => {
        const { tick } = renderWithMarket(home, { respond });

        tick('AAPL', 16_000, SNAPSHOT_TS + 1_000);

        expect(screen.getByText('$720.00')).toBeInTheDocument();
    });

    it('measures the change over the chosen period and keeps the choice in the URL', async () => {
        const user = userEvent.setup();
        const { requests } = renderWithMarket(home, { respond, market: marketStatus() });
        await screen.findByRole('figure');

        await user.click(screen.getByRole('radio', { name: 'past week' }));

        expect(
            await screen.findByRole('figure', { name: 'Portfolio value, past week' })
        ).toBeInTheDocument();
        expect(screen.getByText('+75.00 (+12.00%)')).toBeInTheDocument();
        expect(screen.queryByText('today')).not.toBeInTheDocument();
        expect(window.location.search).toBe('?period=1W');
        expect(requests).toContain('/api/stocks/AAPL/history?period=1W');
        expect(requests).toContain('/api/stocks/MSFT/history?period=1W');
    });

    it('sets the all-time return beside what was put in, and counts the holdings', () => {
        renderWithMarket(home, { respond });

        const todayReturn = screen.getByText("Today's return").closest('div')!;
        const allTime = screen.getByText('All-time return').closest('div')!;
        const putIn = screen.getByText('You put in').closest('div')!;
        expect(within(todayReturn).getByText('+20.00 (+2.94%)')).toBeInTheDocument();
        expect(within(allTime).getByText('+200.00 (+40.00%)')).toBeInTheDocument();
        expect(within(putIn).getByText('$500.00')).toBeInTheDocument();

        const holdings = screen.getByRole('region', { name: 'Holdings' });
        expect(within(holdings).getByText('2 companies')).toBeInTheDocument();
        expect(within(holdings).getAllByRole('listitem')).toHaveLength(2);
        expect(screen.queryByText('Top movers')).not.toBeInTheDocument();
    });

    it('admits a chart that could not be loaded and retries it', async () => {
        const user = userEvent.setup();
        let online = false;
        renderWithMarket(home, { respond: (path) => (online ? respond(path) : undefined) });

        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the chart.");
        expect(screen.getByText('$700.00')).toBeInTheDocument();

        online = true;
        await user.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findByRole('figure')).toBeInTheDocument();
    });

    it('hands over to the new investor Home when nothing is held', () => {
        renderWithMarket(<PortfolioHome portfolio={{ holdings: [] }} stocks={[]} />, { respond });

        expect(screen.getByText('$0.00')).toBeInTheDocument();
        expect(screen.getByText('Nothing invested yet')).toBeInTheDocument();
        expect(screen.queryByRole('figure')).not.toBeInTheDocument();
        expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Holdings' })).not.toBeInTheDocument();
    });
});
