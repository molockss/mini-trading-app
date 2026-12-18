import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { marketStatus } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { MarketSession } from './MarketSession';

const ISOLATES = /[\u2068\u2069]/g;
const at = (iso: string) => () => Date.parse(iso);
const closed = marketStatus({ status: 'closed' });
const chip = () => screen.getByRole('button').textContent.replace(ISOLATES, '');

describe('MarketSession', () => {
    beforeEach(() => {
        vi.stubEnv('TZ', 'Asia/Dubai');
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
    });

    it('says when an open market closes, in the viewer’s own time', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T19:59:00Z')} />, {
            market: marketStatus()
        });

        expect(chip()).toBe('Market open· closes 1:00 AM');
    });

    it('says when a closed market opens later the same day', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T11:10:00Z')} />, { market: closed });

        expect(chip()).toBe('Market closed· opens 6:30 PM');
    });

    it('names the day when the market opens on another day', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T21:30:00Z')} />, {
            market: marketStatus({
                status: 'closed',
                opensAt: '2026-12-21T14:30:00.000Z',
                closesAt: '2026-12-21T21:00:00.000Z'
            })
        });

        expect(chip()).toBe('Market closed· opens Mon 6:30 PM');
    });

    it('keeps the opening time left to right inside Arabic', () => {
        renderWithMarket(<MarketSession now={at('2026-12-18T11:10:00Z')} />, {
            market: closed,
            locale: 'ar'
        });

        expect(screen.getByRole('button').textContent).toMatch(/\u2068\d{1,2}:30\s\S+\u2069/);
    });

    it('counts down in days and hours inside the hours popover', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketSession now={at('2026-12-18T21:30:00Z')} />, {
            market: marketStatus({
                status: 'closed',
                opensAt: '2026-12-21T14:30:00.000Z',
                closesAt: '2026-12-21T21:00:00.000Z'
            })
        });

        await user.click(screen.getByRole('button'));

        expect(screen.getByRole('dialog')).toHaveTextContent('opens in 2d 17h');
    });

    it('moves the countdown on when the minute changes', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        vi.setSystemTime(new Date('2026-12-18T14:19:30Z'));
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        renderWithMarket(<MarketSession />, { market: closed });
        await user.click(screen.getByRole('button'));
        expect(screen.getByRole('dialog')).toHaveTextContent('opens in 11m');

        await act(() => vi.advanceTimersByTimeAsync(31_000));

        expect(screen.getByRole('dialog')).toHaveTextContent('opens in 10m');
    });

    it('opens the hours popover, closes it on Escape and returns focus to the chip', async () => {
        const user = userEvent.setup();
        renderWithMarket(<MarketSession now={at('2026-12-18T15:00:00Z')} />, {
            market: marketStatus({ simulated: true })
        });
        const button = screen.getByRole('button');

        await user.click(button);

        const hours = screen.getByRole('dialog', { name: 'US market hours' });
        expect(hours).toHaveFocus();
        expect(hours.textContent.replace(ISOLATES, '')).toContain(
            'Regular trading runs 6:30 PM to 1:00 AM your time'
        );
        expect(hours).toHaveTextContent('Simulated session: the real market is closed now.');

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(button).toHaveFocus();
    });

    it('renders nothing until the session is known', () => {
        renderWithMarket(<MarketSession />);

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});
