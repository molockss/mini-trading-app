import { describe, expect, it } from 'vitest';
import type { MarketStatus } from './contracts';
import { marketCountdown } from './session';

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
