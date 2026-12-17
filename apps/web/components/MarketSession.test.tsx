import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { marketStatus } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { MarketSession } from './MarketSession';

const at = (iso: string) => () => Date.parse(iso);
const closed = marketStatus({ status: 'closed' });

describe('MarketSession', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('says the market is open, with no countdown while more than an hour remains', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T19:59:00Z')} />, {
            market: marketStatus()
        });

        expect(screen.getByRole('button')).toHaveTextContent(/^Market open$/);
    });

    it('counts down to the close during the last hour', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T20:15:00Z')} />, {
            market: marketStatus()
        });

        expect(screen.getByRole('button')).toHaveTextContent('Market open· closes in 45m');
    });

    it('says when a closed market opens, in hours and minutes', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T11:10:00Z')} />, { market: closed });

        expect(screen.getByRole('button')).toHaveTextContent('Market closed· opens in 3h 20m');
    });

    it('moves the countdown on when the minute changes', async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-18T14:19:30Z'));
        renderWithMarket(<MarketSession />, { market: closed });
        expect(screen.getByRole('button')).toHaveTextContent('opens in 11m');

        await act(() => vi.advanceTimersByTimeAsync(31_000));

        expect(screen.getByRole('button')).toHaveTextContent('opens in 10m');
    });

    it('opens the hours popover, closes it on Escape and returns focus to the chip', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketSession now={at('2026-12-18T15:00:00Z')} />, {
            market: marketStatus({ simulated: true })
        });
        const chip = screen.getByRole('button');

        await user.click(chip);

        const hours = screen.getByRole('dialog', { name: 'US market hours' });
        expect(hours).toHaveFocus();
        expect(hours).toHaveTextContent(/Regular trading runs .+ to .+ your time/);
        expect(hours).toHaveTextContent('Simulated session: the real market is closed now.');

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(chip).toHaveFocus();
    });

    it('renders nothing until the session is known', () => {
        renderWithMarket(<MarketSession />);

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});
