import { describe, expect, it } from 'vitest';
import { chartAxis } from './chartAxis';

const OPEN = Date.UTC(2026, 11, 17, 14, 30);
const HOUR = 3_600_000;
const points = [
    { t: OPEN, p: 15_000 },
    { t: OPEN + 3 * HOUR, p: 14_250 },
    { t: OPEN + 6.5 * HOUR, p: 15_875 }
];

describe('chartAxis', () => {
    it('labels the highest and lowest price and the first and last time', () => {
        expect(chartAxis(points, '1D', 'en', undefined, 'America/New_York')).toEqual({
            high: '$158.75',
            low: '$142.50',
            start: '9:30 AM',
            end: '4:00 PM'
        });
    });

    it('stretches the range to a baseline outside the series', () => {
        const axis = chartAxis(points, '1D', 'en', 14_000, 'America/New_York')!;
        expect(axis.low).toBe('$140.00');
        expect(axis.high).toBe('$158.75');
    });

    it('uses dates on longer periods', () => {
        const axis = chartAxis(points, '1M', 'en', undefined, 'America/New_York')!;
        expect(axis.start).toBe('Dec 17');
    });

    it('keeps Latin digits in Arabic', () => {
        const axis = chartAxis(points, '1D', 'ar', undefined, 'America/New_York')!;
        expect(`${axis.start}${axis.end}${axis.high}`).not.toMatch(/[\u0660-\u0669]/);
        expect(axis.high).toBe('$158.75');
    });

    it('names the weekday on the first label when the day window crosses midnight', () => {
        const overnight = [
            { t: OPEN + 6.8 * HOUR, p: 15_000 },
            { t: OPEN + 30.7 * HOUR, p: 15_100 }
        ];
        const en = chartAxis(overnight, '1D', 'en', undefined, 'America/New_York')!;
        expect(en.start).toBe('Thu 4:18 PM');
        expect(en.end).toBe('4:12 PM');
        const ar = chartAxis(overnight, '1D', 'ar', undefined, 'America/New_York')!;
        expect(ar.start).toMatch(/^الخميس/);
        expect(ar.start).not.toMatch(/[\u0660-\u0669]/);
        expect(ar.end).not.toMatch(/الجمعة|الخميس/);
    });

    it('has one time label for a single point and nothing for an empty series', () => {
        expect(chartAxis(points.slice(0, 1), '1D', 'en')!.end).toBeUndefined();
        expect(chartAxis([], '1D', 'en')).toBeUndefined();
    });
});
