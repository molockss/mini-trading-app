import { describe, expect, it } from 'vitest';
import { axisTime } from './chartTime';

const OPEN = Date.parse('2026-12-18T14:30:00Z') / 1000;
const HALF_HOUR = 30 * 60;

function ticks(locale: 'en' | 'ar', minutes: number): string[] {
    const count = Math.floor((minutes * 60) / HALF_HOUR) + 1;
    return Array.from({ length: count }, (_, index) =>
        axisTime(locale, '1D', OPEN + index * HALF_HOUR)
    );
}

describe('the 1D time axis', () => {
    it.each(['en', 'ar'] as const)(
        'never repeats a label across the first 90 minutes of a session (%s)',
        (locale) => {
            const labels = ticks(locale, 90);

            expect(new Set(labels).size).toBe(labels.length);
        }
    );

    it.each(['en', 'ar'] as const)(
        'never repeats a label across a full 6.5-hour session (%s)',
        (locale) => {
            const labels = ticks(locale, 390);

            expect(new Set(labels).size).toBe(labels.length);
        }
    );

    it('shows the minutes, so half-hour ticks read apart', () => {
        expect(axisTime('en', '1D', OPEN)).toMatch(/^\d{1,2}:30\s[AP]M$/);
        expect(axisTime('en', '1D', OPEN + HALF_HOUR)).toMatch(/^\d{1,2}:00\s[AP]M$/);
    });
});
