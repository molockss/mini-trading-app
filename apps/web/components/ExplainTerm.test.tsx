import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StatsGrid } from './StatsGrid';

const stats = {
    dayHigh: 15_500,
    dayLow: 14_500,
    yearHigh: 19_000,
    yearLow: 11_000,
    volume: 1_200_000,
    marketCap: 250_000_000_000
};

describe('ExplainTerm', () => {
    it('explains a term in one sentence and hands focus back when dismissed', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StatsGrid stats={stats} previousClose={14_000} />);
        const term = screen.getByRole('button', { name: 'Previous close' });

        await user.click(term);

        const explanation = screen.getByRole('dialog', { name: 'What is Previous close?' });
        expect(explanation).toHaveFocus();
        expect(explanation).toHaveTextContent(
            "The price at the end of the last trading day. Today's change is measured from it."
        );

        await user.click(screen.getByRole('button', { name: 'Got it' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(term).toHaveFocus();
    });

    it('closes on Escape and shows one explanation at a time', async () => {
        const user = userEvent.setup();
        renderWithMarket(<StatsGrid stats={stats} previousClose={14_000} />);

        await user.click(screen.getByRole('button', { name: 'Volume' }));
        await user.click(screen.getByRole('button', { name: 'Market cap' }));

        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('dialog')).toHaveTextContent('What is Market cap?');

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Market cap' })).toHaveFocus();
    });
});
