import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithMarket } from '@/test/renderWithMarket';
import { PositionCard } from './PositionCard';

const card = (quantity: number) => (
    <PositionCard
        holding={{ symbol: 'MSFT', quantity, averageCost: 35_000 }}
        price={40_000}
        previousClose={39_000}
    />
);

describe('PositionCard', () => {
    it('shows the dirham equivalent under the value and names the rate once', () => {
        renderWithMarket(card(2_500_000));

        expect(screen.getByText('$1,000.00')).toBeInTheDocument();
        expect(screen.getByText('≈ AED 3,672.50')).toBeInTheDocument();
        expect(screen.getAllByText('1 USD = 3.6725 AED, fixed peg')).toHaveLength(1);
    });

    it('reads fractional, single and whole quantities naturally', () => {
        const { rerender } = renderWithMarket(card(2_500_000));
        expect(screen.getByText('2.5 shares at an average of $350.00')).toBeInTheDocument();

        rerender(card(34_100));
        expect(screen.getByText('0.0341 shares at an average of $350.00')).toBeInTheDocument();

        rerender(card(1_000_000));
        expect(screen.getByText('1 share at an average of $350.00')).toBeInTheDocument();
    });
});
