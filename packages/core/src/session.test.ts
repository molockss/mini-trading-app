import { describe, expect, it } from 'vitest';
import type { MarketStatus } from './contracts';
import { marketCountdown, nextSessionCheckIn } from './session';

const session: MarketStatus = {
    status: 'open',
    opensAt: '2026-01-15T14:30:00.000Z',
    closesAt: '2026-01-15T21:00:00.000Z',
    sessionDate: '2026-01-15',
    simulated: false
};

describe('marketCountdown', () => {
    it('counts down to the close while the market is open', () => {
        const now = Date.UTC(2026, 0, 15, 18, 45);
        expect(marketCountdown(session, now)).toEqual({ until: 'close', hours: 2, minutes: 15 });
    });

    it('counts down to the open while the market is closed', () => {
        const now = Date.UTC(2026, 0, 14, 22, 0);
        expect(marketCountdown({ ...session, status: 'closed' }, now)).toEqual({
            until: 'open',
            hours: 16,
            minutes: 30
        });
    });

    it('rounds a partial minute up and never goes negative', () => {
        const close = Date.UTC(2026, 0, 15, 21);
        expect(marketCountdown(session, close - 1)).toMatchObject({ hours: 0, minutes: 1 });
        expect(marketCountdown(session, close + 60_000)).toMatchObject({ hours: 0, minutes: 0 });
    });
});

describe('nextSessionCheckIn', () => {
    const close = Date.UTC(2026, 0, 15, 21);

    it('waits a minute when the next open or close is further away than that', () => {
        expect(nextSessionCheckIn(session, close - 3 * 60_000)).toBe(60_000);
        expect(nextSessionCheckIn(undefined, close)).toBe(60_000);
    });

    it('lands on the close while open and on the open while closed', () => {
        const open = Date.UTC(2026, 0, 15, 14, 30);

        expect(nextSessionCheckIn(session, close - 25_000)).toBe(25_000);
        expect(nextSessionCheckIn({ ...session, status: 'closed' }, open - 40_000)).toBe(40_000);
    });

    it('keeps asking every few seconds once the boundary has passed', () => {
        expect(nextSessionCheckIn(session, close - 1_000)).toBe(5_000);
        expect(nextSessionCheckIn(session, close + 10 * 60_000)).toBe(5_000);
    });
});
