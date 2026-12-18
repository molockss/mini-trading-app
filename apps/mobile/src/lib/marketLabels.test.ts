import type { MarketStatus } from '@trading/core';
import { createTranslator } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import {
    changePeriodLabel,
    closedNote,
    marketChipLabel,
    marketCountdownLabel,
    marketCountdownLine
} from './marketLabels';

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

describe('marketCountdownLabel', () => {
    it('counts down to the open in hours and minutes', () => {
        expect(marketCountdownLabel(closed, at('11:10'), en)).toBe('opens in 3h 20m');
    });

    it('counts in days over a weekend instead of piling up hours', () => {
        const monday = { ...closed, opensAt: '2026-12-21T14:30:00.000Z' };
        expect(marketCountdownLabel(monday, at('21:30'), en)).toBe('opens in 2d 17h');
        expect(marketCountdownLabel(monday, Date.parse('2026-12-20T14:31:00.000Z'), en)).toBe(
            'opens in 23h 59m'
        );
    });

    it('drops the hours inside the last hour', () => {
        expect(marketCountdownLabel(closed, at('14:05'), en)).toBe('opens in 25m');
    });

    it('says nothing about the close until the last 60 minutes', () => {
        expect(marketCountdownLabel(open, at('19:59'), en)).toBeUndefined();
        expect(marketCountdownLabel(open, at('20:00'), en)).toBe('closes in 1h 0m');
        expect(marketCountdownLabel(open, at('20:45'), en)).toBe('closes in 15m');
    });

    it('says nothing once the target time has passed', () => {
        expect(marketCountdownLabel(closed, at('14:30'), en)).toBeUndefined();
        expect(marketCountdownLabel(open, at('21:05'), en)).toBeUndefined();
    });

    it('keeps Latin digits in Arabic', () => {
        expect(plain(marketCountdownLabel(closed, at('11:10'), ar)!)).toBe('تفتح بعد 3 س 20 د');
    });
});

describe('marketCountdownLine', () => {
    it('is only the state while the market is open and not about to close', () => {
        expect(marketCountdownLine(open, at('16:00'), en)).toBe('Market open');
    });

    it('joins the state and the countdown', () => {
        expect(marketCountdownLine(closed, at('11:10'), en)).toBe(
            'Market closed · opens in 3h 20m'
        );
        expect(marketCountdownLine(open, at('20:45'), en)).toBe('Market open · closes in 15m');
    });
});

describe('marketChipLabel', () => {
    const chip = (market: MarketStatus, now: number, zone = 'Asia/Dubai') =>
        plain(marketChipLabel(market, now, 'en', en, zone)).replace(/\s/g, ' ');

    it('gives the local opening time while closed', () => {
        expect(chip(closed, at('11:10'))).toBe('Market closed · opens 6:30 PM');
    });

    it('gives the local closing time while open', () => {
        expect(chip(open, at('16:00'), 'America/New_York')).toBe('Market open · closes 4:00 PM');
    });

    it('names the weekday when the time is not today where the reader is', () => {
        expect(chip(open, at('16:00'))).toBe('Market open · closes Sat 1:00 AM');
        const monday = { ...closed, opensAt: '2026-12-21T14:30:00.000Z' };
        expect(chip(monday, at('21:30'))).toBe('Market closed · opens Mon 6:30 PM');
    });

    it('is only the state once the time has passed', () => {
        expect(chip(open, Date.parse('2026-12-18T21:05:00.000Z'))).toBe('Market open');
    });

    it('says the session is simulated instead of giving a closing time', () => {
        expect(chip({ ...open, simulated: true }, at('11:10'))).toBe(
            'Market open · simulated session'
        );
        expect(chip({ ...closed, simulated: true }, at('11:10'))).toBe(
            'Market closed · opens 6:30 PM'
        );
    });

    it('keeps Latin digits in Arabic and lets the time follow the sentence', () => {
        const label = marketChipLabel(closed, at('11:10'), 'ar', ar, 'Asia/Dubai');
        expect(label).not.toContain('\u2066');
        expect(plain(label).replace(/\s/g, ' ')).toBe('السوق مغلقة · تفتح 6:30 م');
    });
});

describe('changePeriodLabel', () => {
    it('says today while the market is open and at close once it has shut', () => {
        expect(changePeriodLabel('1D', false, en)).toBe('today');
        expect(changePeriodLabel('1D', true, en)).toBe('at close');
    });

    it('names the period for anything longer, open or closed', () => {
        expect(changePeriodLabel('1M', false, en)).toBe('past month');
        expect(changePeriodLabel('1Y', true, en)).toBe('past year');
    });
});

describe('closedNote', () => {
    it('gives the local opening time only while the market is closed', () => {
        const note = closedNote(closed, at('11:10'), 'en', en, 'Asia/Dubai');
        expect(plain(note!).replace(/\s/g, ' ')).toBe(
            'Markets open 6:30 PM. This is where you finished the last session.'
        );
        expect(closedNote(open, at('11:10'), 'en', en, 'Asia/Dubai')).toBeUndefined();
        expect(closedNote(undefined, at('11:10'), 'en', en)).toBeUndefined();
    });
});
