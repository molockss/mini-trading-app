import { lightColors } from '@trading/tokens';
import type { PricePoint } from '@trading/core';
import { LocaleProvider } from '@trading/core/react';
import { describe, expect, it } from 'vitest';
import { PortfolioChart } from '@/components/home/PortfolioChart';
import { LineChart } from '@/components/LineChart';
import { Sparkline } from '@/components/Sparkline';
import { renderWithMarket } from './renderWithMarket';

const OPEN = Date.UTC(2026, 11, 18, 14, 30);
const MINUTE = 60_000;
const COUNTS = [1, 2, 6];

function session(count: number, step = 25): PricePoint[] {
    return Array.from({ length: count }, (_, index) => ({
        t: OPEN + index * MINUTE,
        p: 15_000 + index * step
    }));
}

function drawn(container: HTMLElement) {
    const paths = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d')!);
    const dots = [...container.querySelectorAll('circle')].flatMap((dot) => [
        dot.getAttribute('cx'),
        dot.getAttribute('cy')
    ]);
    return { paths, dots };
}

function expectSound({ paths, dots }: ReturnType<typeof drawn>) {
    expect(paths.length).toBeGreaterThan(0);
    for (const value of [...paths, ...dots]) expect(value).not.toMatch(/NaN|Infinity|undefined/);
}

describe('Sparkline early in a session', () => {
    it.each(COUNTS)('draws %i points as one sound line', (count) => {
        const { container } = renderWithMarket(
            <Sparkline
                points={session(count).map((point) => point.p)}
                direction="up"
                palette={lightColors}
                width={56}
                height={24}
            />
        );
        const shapes = drawn(container);
        expectSound(shapes);
        expect(shapes.paths).toHaveLength(1);
    });

    it('draws a single point as a flat line and nothing at all for an empty series', () => {
        const one = renderWithMarket(
            <Sparkline
                points={[15_000]}
                direction="flat"
                palette={lightColors}
                width={56}
                height={24}
            />
        );
        expect(drawn(one.container).paths).toEqual(['M0.0 22.0 L56.0 22.0']);
        const none = renderWithMarket(
            <Sparkline points={[]} direction="flat" palette={lightColors} width={56} height={24} />
        );
        expect(none.container.querySelector('svg')).toBeNull();
    });
});

describe('LineChart early in a session', () => {
    it.each(COUNTS)('draws %i points with a line, an area and an end dot', (count) => {
        const { container } = renderWithMarket(
            <LocaleProvider locale="en">
                <LineChart points={session(count)} period="1D" direction="up" label="Apple" />
            </LocaleProvider>
        );
        const shapes = drawn(container);
        expectSound(shapes);
        expect(shapes.paths).toHaveLength(2);
        expect(shapes.dots).toHaveLength(2);
    });

    it.each(COUNTS)('draws %i unchanged prices as a flat line', (count) => {
        const { container } = renderWithMarket(
            <LocaleProvider locale="en">
                <LineChart points={session(count, 0)} period="1D" direction="flat" label="Apple" />
            </LocaleProvider>
        );
        const line = drawn(container).paths[1]!;
        const heights = new Set(line.match(/ [\d.]+/g));
        expect(heights.size).toBe(1);
    });

    it('draws nothing for an empty series', () => {
        const { container } = renderWithMarket(
            <LocaleProvider locale="en">
                <LineChart points={[]} period="1D" direction="flat" label="Apple" />
            </LocaleProvider>
        );
        expect(container.querySelector('svg')).toBeNull();
    });
});

describe('Home chart early in a session', () => {
    it.each(COUNTS)('draws %i points against the previous close', (count) => {
        const points = session(count);
        const { container, getByText } = renderWithMarket(
            <LocaleProvider locale="en">
                <PortfolioChart
                    chart={{
                        series: {
                            points,
                            base: 14_800,
                            period: '1D',
                            change: { amount: 200, basisPoints: 135, direction: 'up' }
                        },
                        isSwitchingPeriod: false,
                        failed: false,
                        retry: () => undefined
                    }}
                />
            </LocaleProvider>
        );
        expectSound(drawn(container));
        expect(getByText('Previous close')).toBeTruthy();
    });
});
