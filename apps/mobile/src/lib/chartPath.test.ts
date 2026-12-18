import { describe, expect, it } from 'vitest';
import { chartPath, nearestIndex } from './chartPath';

describe('chartPath', () => {
    it('spans the full width and puts higher prices nearer the top', () => {
        const path = chartPath([100, 200], 100, 50, 0)!;
        expect(path.line).toBe('M0.0 50.0 L100.0 0.0');
        expect(path.firstY).toBe(50);
        expect(path.lastY).toBe(0);
    });

    it('makes room for a baseline outside the series and reports where it sits', () => {
        const path = chartPath([100, 200], 100, 50, 0, 0)!;
        expect(path.baselineY).toBe(50);
        expect(path.firstY).toBe(25);
        expect(chartPath([100, 200], 100, 50, 0)!.baselineY).toBe(50);
    });

    it('closes the area along the bottom edge', () => {
        expect(chartPath([1, 2, 3], 10, 10)!.area.endsWith('L10 10 L0 10 Z')).toBe(true);
    });

    it('draws a flat series as a straight line instead of dividing by zero', () => {
        const path = chartPath([5, 5, 5], 20, 10, 0)!;
        expect(path.line).toBe('M0.0 10.0 L10.0 10.0 L20.0 10.0');
    });

    it('returns nothing when there is nothing to draw', () => {
        expect(chartPath([], 10, 10)).toBeNull();
        expect(chartPath([1, 2], 0, 10)).toBeNull();
    });
});

describe('chartPath with a short session', () => {
    const finite = (path: string) => !/NaN|Infinity|undefined/.test(path);

    it('draws a single point as a flat line across the full width', () => {
        const path = chartPath([42], 100, 50, 0)!;
        expect(path.line).toBe('M0.0 50.0 L100.0 50.0');
        expect(path.coords).toEqual([[0, 50]]);
        expect(path.lastY).toBe(50);
        expect(finite(path.area)).toBe(true);
    });

    it('places a single point against its baseline', () => {
        const path = chartPath([110], 100, 50, 0, 100)!;
        expect(path.line).toBe('M0.0 0.0 L100.0 0.0');
        expect(path.baselineY).toBe(50);
    });

    it.each([1, 2, 6])('never produces a broken path with %i points', (count) => {
        const rising = Array.from({ length: count }, (_, index) => 100 + index);
        const flat = Array.from({ length: count }, () => 100);
        for (const values of [rising, flat]) {
            const path = chartPath(values, 56, 24, 2)!;
            expect(finite(path.line)).toBe(true);
            expect(finite(path.area)).toBe(true);
            expect(path.coords).toHaveLength(count);
            expect(path.coords.flat().every(Number.isFinite)).toBe(true);
        }
    });

    it('spaces points evenly whatever their timestamps are', () => {
        const path = chartPath([1, 2, 3, 4, 5, 6], 100, 10, 0)!;
        expect(path.coords.map(([x]) => x)).toEqual([0, 20, 40, 60, 80, 100]);
    });
});

describe('nearestIndex', () => {
    it('maps a touch position to the closest point and clamps at the edges', () => {
        expect(nearestIndex(0, 100, 5)).toBe(0);
        expect(nearestIndex(49, 100, 5)).toBe(2);
        expect(nearestIndex(100, 100, 5)).toBe(4);
        expect(nearestIndex(-20, 100, 5)).toBe(0);
        expect(nearestIndex(500, 100, 5)).toBe(4);
    });
});
