import { describe, expect, it } from 'vitest';
import { baselineLabelBox } from './baselineLabel';

const label = { width: 100, height: 16 };
const size = { width: 300, height: 150 };

describe('baselineLabelBox', () => {
    it('sits above the baseline at the trailing end when the line is clear of it', () => {
        const box = baselineLabelBox(
            {
                ...size,
                baselineY: 100,
                coords: [
                    [0, 110],
                    [150, 60],
                    [300, 20]
                ]
            },
            label
        );
        expect(box).toEqual({ left: 188, top: 82 });
    });

    it('drops below the baseline when the last stretch of the line runs through it', () => {
        const box = baselineLabelBox(
            {
                ...size,
                baselineY: 100,
                coords: [
                    [0, 40],
                    [200, 90],
                    [300, 90]
                ]
            },
            label
        );
        expect(box).toEqual({ left: 188, top: 102 });
    });

    it('moves to the leading end when the line crosses the baseline under the trailing end', () => {
        const box = baselineLabelBox(
            {
                ...size,
                baselineY: 100,
                coords: [
                    [0, 20],
                    [180, 20],
                    [200, 130],
                    [300, 70]
                ]
            },
            label
        );
        expect(box).toEqual({ left: 12, top: 82 });
    });

    it('sees a segment that passes through the label without a point inside it', () => {
        const box = baselineLabelBox(
            {
                ...size,
                baselineY: 100,
                coords: [
                    [0, 40],
                    [300, 120]
                ]
            },
            label
        );
        expect(box).toEqual({ left: 12, top: 82 });
    });

    it('never leaves the chart when the baseline is at an edge', () => {
        const top = baselineLabelBox(
            {
                ...size,
                baselineY: 4,
                coords: [
                    [0, 100],
                    [300, 100]
                ]
            },
            label
        );
        expect(top.top).toBe(6);
        const bottom = baselineLabelBox(
            {
                ...size,
                baselineY: 146,
                coords: [
                    [0, 20],
                    [300, 20]
                ]
            },
            label
        );
        expect(bottom.top).toBe(128);
    });

    it('keeps the trailing spot above the baseline when every spot is crossed', () => {
        const coords = Array.from(
            { length: 61 },
            (_, index) => [index * 5, index % 2 ? 70 : 130] as const
        );
        expect(baselineLabelBox({ ...size, baselineY: 100, coords }, label)).toEqual({
            left: 188,
            top: 82
        });
    });

    it('handles a single point', () => {
        expect(baselineLabelBox({ ...size, baselineY: 100, coords: [[0, 90]] }, label).top).toBe(
            102
        );
    });

    it('stays out of the bands kept for the high and low labels', () => {
        const high = baselineLabelBox(
            {
                ...size,
                band: 22,
                baselineY: 30,
                coords: [
                    [0, 120],
                    [300, 120]
                ]
            },
            label
        );
        expect(high.top).toBe(32);
        const low = baselineLabelBox(
            {
                ...size,
                band: 22,
                baselineY: 126,
                coords: [
                    [0, 40],
                    [300, 40]
                ]
            },
            label
        );
        expect(low.top).toBe(108);
    });
});
