import { createTranslator } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import type { MarketStatus } from './contracts';
import { formatClockTime, sessionCountdownLabel, sessionTime } from './sessionLabels';

const en = createTranslator('en');
const ar = createTranslator('ar');
const session = {
    opensAt: '2026-12-18T14:30:00.000Z',
    closesAt: '2026-12-18T21:00:00.000Z',
    sessionDate: '2026-12-18',
    simulated: false
};
const open: MarketStatus = { ...session, status: 'open' };
const closed: MarketStatus = { ...session, status: 'closed' };
const at = (time: string) => Date.parse(`2026-12-18T${time}:00.000Z`);
const plain = (text: string) => text.replace(/[\u2066-\u2069]/g, '');

describe('sessionTime', () => {
    it('shows the session time in the given time zone', () => {
        expect(sessionTime(session.opensAt, 'en', 'Asia/Dubai')).toMatch(/^6:30\sPM$/);
        expect(sessionTime(session.closesAt, 'en', 'America/New_York')).toMatch(/^4:00\sPM$/);
    });

    it('keeps Latin digits in Arabic', () => {
        expect(sessionTime(session.opensAt, 'ar', 'Asia/Dubai')).toMatch(/^6:30\sم$/);
    });

    it('names the weekday only when the time is not today where the reader is', () => {
        const spaced = (text: string) => text.replace(/\s/g, ' ');
        expect(spaced(sessionTime(session.closesAt, 'en', 'Asia/Dubai', at('16:00')))).toBe(
            'Sat 1:00 AM'
        );
        expect(spaced(sessionTime(session.opensAt, 'en', 'Asia/Dubai', at('11:10')))).toBe(
            '6:30 PM'
        );
    });
});

describe('sessionCountdownLabel', () => {
    it('counts down to the open in hours and minutes, then minutes alone', () => {
        expect(sessionCountdownLabel(closed, at('11:10'), en)).toBe('opens in 3h 20m');
        expect(sessionCountdownLabel(closed, at('14:05'), en)).toBe('opens in 25m');
    });

    it('counts in days and hours across a weekend', () => {
        const monday = { ...closed, opensAt: '2026-12-21T14:30:00.000Z' };
        expect(sessionCountdownLabel(monday, at('21:30'), en)).toBe('opens in 2d 17h');
    });

    it('counts down to the close however far away it is', () => {
        expect(sessionCountdownLabel(open, at('16:00'), en)).toBe('closes in 5h 0m');
        expect(sessionCountdownLabel(open, at('20:45'), en)).toBe('closes in 15m');
    });

    it('says nothing once the moment has arrived', () => {
        expect(sessionCountdownLabel(closed, at('14:30'), en)).toBeUndefined();
        expect(sessionCountdownLabel(open, at('21:05'), en)).toBeUndefined();
    });

    it('reads in Arabic with Latin digits', () => {
        expect(plain(sessionCountdownLabel(closed, at('11:10'), ar)!)).toBe('تفتح بعد 3 س 20 د');
    });
});

describe('formatClockTime', () => {
    it('writes a moment as a clock time with Latin digits in both languages', () => {
        const moment = Date.parse('2026-12-18T14:30:00.000Z');
        expect(formatClockTime(moment, 'en')).toBe(sessionTime('2026-12-18T14:30:00.000Z', 'en'));
        expect(formatClockTime(moment, 'ar')).toMatch(/^\d{1,2}:30\s[صم]$/);
    });
});
