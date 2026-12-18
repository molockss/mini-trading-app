import { createTranslator } from '@trading/translations';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { marketStatus } from '@/test/fixtures';
import { nextSessionChange, sessionClock } from './sessionClock';

const FIRST_STRONG_ISOLATE = '\u2068';
const POP_ISOLATE = '\u2069';
const OPENS = '2026-12-18T14:30:00.000Z';
const BEFORE_OPEN = Date.parse('2026-12-18T11:00:00Z');

describe('sessionClock', () => {
    beforeEach(() => {
        vi.stubEnv('TZ', 'Asia/Dubai');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('writes an Arabic time as the digits then the day period, in an isolate that follows its own direction', () => {
        expect(sessionClock('ar', OPENS)).toBe(`${FIRST_STRONG_ISOLATE}6:30 م${POP_ISOLATE}`);
    });

    it('writes an English time the same way', () => {
        expect(sessionClock('en', OPENS)).toBe(`${FIRST_STRONG_ISOLATE}6:30 PM${POP_ISOLATE}`);
    });

    it('puts the verb before the time in the Arabic chip', () => {
        const text = nextSessionChange(
            marketStatus({ status: 'closed' }),
            BEFORE_OPEN,
            'ar',
            createTranslator('ar')
        );
        const plain = text.replace(/[\u2066-\u2069]/g, '');

        expect(plain).toBe('تفتح 6:30 م');
    });

    it('names a simulated session instead of inventing a closing time', () => {
        const text = nextSessionChange(
            marketStatus({ status: 'open', simulated: true }),
            BEFORE_OPEN,
            'en',
            createTranslator('en')
        );

        expect(text).toBe('simulated session');
    });
});
