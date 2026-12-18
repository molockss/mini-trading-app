import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { loadPriceChart } from '@/lib/loadPriceChart';
import { renderWithMarket } from '@/test/renderWithMarket';
import { LazyPriceChart } from './LazyPriceChart';

vi.mock('@/lib/loadPriceChart', () => ({ loadPriceChart: vi.fn() }));

it('downloads the chart again on retry after the first download failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(loadPriceChart)
        .mockRejectedValueOnce(new Error('Loading chunk failed'))
        .mockResolvedValue(({ label }) => <figure aria-label={label} />);
    const user = userEvent.setup();
    renderWithMarket(<LazyPriceChart points={[]} period="1D" direction="up" label="Apple price" />);

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load this chart.");

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('figure', { name: 'Apple price' })).toBeInTheDocument();
    expect(loadPriceChart).toHaveBeenCalledTimes(2);
});
