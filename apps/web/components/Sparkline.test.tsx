import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sparkline } from './Sparkline';

const drawn = (points: number[]) => {
    const { container } = render(<Sparkline points={points} direction="up" />);
    return {
        svg: container.querySelector('svg'),
        line: container.querySelector('polyline')?.getAttribute('points')
    };
};

describe('Sparkline', () => {
    it('keeps its place in the row with no line before the session has a price', () => {
        const { svg, line } = drawn([]);

        expect(svg).toBeInTheDocument();
        expect(line).toBe('');
    });

    it('draws one price as a flat line across the full width', () => {
        expect(drawn([15_000]).line).toBe('0.0,22.0 64.0,22.0');
    });

    it('draws two prices edge to edge', () => {
        expect(drawn([15_000, 15_100]).line).toBe('0.0,22.0 64.0,2.0');
    });

    it('never produces a coordinate that is not a number', () => {
        for (const points of [[], [1], [1, 1], [1, 2, 3, 2, 1, 3]]) {
            expect(drawn(points).line).not.toMatch(/NaN|Infinity/);
        }
    });
});
