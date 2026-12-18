import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SNAPSHOT_TS, stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { StaleNote } from './StaleNote';
import { StaleStrip } from './StaleStrip';
import { StockRow } from './StockRow';

const page = (
    <>
        <StaleStrip />
        <StaleNote />
        <ul>
            <StockRow
                stock={stock({ symbol: 'AAPL', price: 15000, previousClose: 14000 })}
                position={1}
                listSize={1}
            />
        </ul>
    </>
);

const FIRST_RECONNECT_MS = 600;
const SILENCE_BEFORE_RECONNECT_MS = 12_600;

describe('when prices stop being live', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('says nothing while the feed is live', () => {
        renderWithMarket(page);

        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('says when prices paused and that it is reconnecting', () => {
        const { drop } = renderWithMarket(page);

        drop();

        expect(screen.getByRole('status')).toHaveTextContent(
            /^Prices paused at .?\d{1,2}:\d{2}\s[AP]M.?Reconnecting…$/
        );
    });

    it('says the device is offline when that is why', () => {
        const { drop } = renderWithMarket(page);
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

        drop();
        act(() => void window.dispatchEvent(new Event('offline')));

        expect(screen.getByRole('status')).toHaveTextContent('No internet connection');
    });

    it('says the device is offline at once, before the feed has gone quiet', () => {
        renderWithMarket(page);
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

        act(() => void window.dispatchEvent(new Event('offline')));

        expect(screen.getByRole('status')).toHaveTextContent('No internet connection');
        expect(screen.getByText('$150.00')).toHaveClass('text-stale');
    });

    it('admits prices are not live, without a time, when the feed never sent a frame', () => {
        vi.useFakeTimers();
        renderWithMarket(page, { silentFeed: true });

        expect(screen.getByRole('status')).toBeEmptyDOMElement();

        act(() => void vi.advanceTimersByTime(SILENCE_BEFORE_RECONNECT_MS));

        expect(screen.getByRole('status')).toHaveTextContent(/^Not live\.Reconnecting…$/);
        expect(screen.getByText('Not live. Reconnecting…')).toBeInTheDocument();
        expect(screen.getByText('$150.00')).toHaveClass('text-stale');
    });

    it('speaks Arabic on an Arabic page', () => {
        const { drop } = renderWithMarket(page, { locale: 'ar' });

        drop();

        expect(screen.getByRole('status')).toHaveTextContent('جارٍ إعادة الاتصال');
    });

    it('says it is back live for a moment, then gets out of the way', () => {
        vi.useFakeTimers();
        const { drop, restore } = renderWithMarket(page);

        drop();
        act(() => void vi.advanceTimersByTime(FIRST_RECONNECT_MS));
        restore();

        expect(screen.getByRole('status')).toHaveTextContent('Back live');

        act(() => void vi.advanceTimersByTime(1000));

        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('greys the price, the change and the sparkline but keeps the direction arrow', () => {
        const { drop, container } = renderWithMarket(page);
        const row = screen.getByRole('listitem');

        expect(row.querySelector('.text-stale')).toBeNull();

        drop();

        expect(screen.getByText('$150.00')).toHaveClass('text-stale');
        expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
        expect(row.querySelectorAll('.text-positive, .text-negative')).toHaveLength(0);
        expect(row.querySelectorAll('.text-stale svg').length).toBeGreaterThan(0);
    });

    it('flashes a new price while live and stops flashing once stale', () => {
        const { tick, drop } = renderWithMarket(page);

        tick('AAPL', 15100, SNAPSHOT_TS + 1_000);

        expect(screen.getByText('$151.00').className).toMatch(/animate-flash-up/);

        drop();

        expect(screen.getByText('$151.00').className).not.toMatch(/animate-flash/);
    });

    it('notes on the stock page when the price is from', () => {
        const { drop } = renderWithMarket(page);

        expect(screen.queryByText(/Not live\./)).not.toBeInTheDocument();

        drop();

        expect(screen.getByText(/^As of .+\. Not live\. Reconnecting…$/)).toBeInTheDocument();
    });
});
