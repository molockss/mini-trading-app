import { describe, expect, it } from 'vitest';
import { chartSeries } from './chartSeries';

const OPEN = Date.parse('2026-12-18T14:30:00Z');
const minute = (index: number, p: number) => ({ t: OPEN + index * 60_000, p });

describe('chartSeries', () => {
    it('draws nothing for an empty history', () => {
        expect(chartSeries([])).toEqual([]);
    });

    it('turns the single point of a session that just opened into a short flat line', () => {
        const [lead, only, ...rest] = chartSeries([minute(0, 15_000)]);

        expect(rest).toEqual([]);
        expect(only).toEqual({ time: OPEN / 1000, value: 150 });
        expect(lead).toEqual({ time: OPEN / 1000 - 60, value: 150 });
    });

    it('plots two and six points as they are', () => {
        expect(chartSeries([minute(0, 15_000), minute(1, 15_100)])).toEqual([
            { time: OPEN / 1000, value: 150 },
            { time: OPEN / 1000 + 60, value: 151 }
        ]);
        expect(
            chartSeries(Array.from({ length: 6 }, (_, index) => minute(index, 15_000)))
        ).toHaveLength(6);
    });

    it('keeps time strictly increasing across overnight and weekend gaps', () => {
        const friday = Date.parse('2026-12-18T20:59:00Z');
        const monday = Date.parse('2026-12-21T14:30:00Z');
        const series = chartSeries([
            { t: friday, p: 100 },
            { t: friday + 400, p: 101 },
            { t: monday, p: 102 }
        ]);

        expect(series.map((point) => point.time)).toEqual([friday / 1000, monday / 1000]);
        expect(series[0]?.value).toBe(1);
    });
});
