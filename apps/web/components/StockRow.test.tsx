import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SNAPSHOT_TS, stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StockRow } from './StockRow';

const apple = stock({ symbol: 'AAPL', name: 'Apple', price: 15_000 });

describe('StockRow', () => {
    it('shows the server snapshot price, then the live price once a newer tick arrives', () => {
        const { tick } = renderWithMarket(<StockRow stock={apple} position={1} listSize={1} />);
        expect(screen.getByText('$150.00')).toBeInTheDocument();

        tick('AAPL', 15_125, SNAPSHOT_TS + 1_000);

        expect(screen.getByText('$151.25')).toBeInTheDocument();
        expect(screen.queryByText('$150.00')).not.toBeInTheDocument();
    });

    it('ignores a tick for a different symbol', () => {
        const { tick } = renderWithMarket(<StockRow stock={apple} position={1} listSize={1} />);

        tick('MSFT', 42_000, SNAPSHOT_TS + 1_000);

        expect(screen.getByText('$150.00')).toBeInTheDocument();
        expect(screen.queryByText('$420.00')).not.toBeInTheDocument();
    });

    it('keeps the snapshot when a quote is older than it, and takes one that is newer', () => {
        const { tick } = renderWithMarket(<StockRow stock={apple} position={1} listSize={1} />);

        tick('AAPL', 9_900, SNAPSHOT_TS - 1);
        expect(screen.getByText('$150.00')).toBeInTheDocument();

        tick('AAPL', 15_200, SNAPSHOT_TS + 1);
        expect(screen.getByText('$152.00')).toBeInTheDocument();
    });

    it('colours the sparkline by the change shown beside it, not by its own slope', () => {
        const fallingButUp = stock({
            symbol: 'AAPL',
            price: 15_000,
            previousClose: 14_000,
            sparkline: [16_000, 15_500, 15_000]
        });
        const { container, tick } = renderWithMarket(
            <StockRow stock={fallingButUp} position={1} listSize={1} />
        );
        const sparkline = container.querySelector('svg[viewBox="0 0 64 24"]');

        expect(sparkline).toHaveClass('text-positive');

        tick('AAPL', 13_000, SNAPSHOT_TS + 1_000);

        expect(sparkline).toHaveClass('text-negative');
    });
});
