import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithMarket } from '@/test/renderWithMarket';
import { LazyPriceChart } from './LazyPriceChart';

let broken = true;

vi.mock('./PriceChart', () => ({
    PriceChart: ({ label }: { label: string }) => {
        if (broken) throw new Error('canvas unavailable');
        return <figure aria-label={label} />;
    }
}));

describe('LazyPriceChart', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        broken = true;
    });

    it('keeps the rest of the page when the chart crashes, and draws it on retry', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const user = userEvent.setup();
        renderWithMarket(
            <>
                <p>$150.00</p>
                <LazyPriceChart points={[]} period="1D" direction="up" label="Apple price" />
            </>
        );

        expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load this chart.");
        expect(screen.getByText('$150.00')).toBeInTheDocument();

        broken = false;
        await user.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findByRole('figure', { name: 'Apple price' })).toBeInTheDocument();
    });
});
