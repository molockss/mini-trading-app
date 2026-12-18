import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { WindowedRows } from './WindowedRows';

const ROW = 64;
const OVERSCAN = 6;
const TOTAL = 1_000;
const stocks = Array.from({ length: TOTAL }, (_, index) => stock({ symbol: `S${index + 1}` }));

let listOffset = 0;
let scrollY = 0;

function show({ offset = 0, viewport = 640 } = {}) {
    listOffset = offset;
    window.innerHeight = viewport;
    return renderWithMarket(<WindowedRows stocks={stocks} listSize={TOTAL} />);
}

function scrollTo(y: number) {
    scrollY = y;
    act(() => void window.dispatchEvent(new Event('scroll')));
}

function resizeTo(height: number) {
    window.innerHeight = height;
    act(() => void window.dispatchEvent(new Event('resize')));
}

function rendered() {
    const rows = screen.getAllByRole('listitem');
    const list = screen.getByRole('list');
    return {
        first: Number(rows[0]?.getAttribute('aria-posinset')),
        last: Number(rows.at(-1)?.getAttribute('aria-posinset')),
        count: rows.length,
        above: list.style.paddingTop,
        below: list.style.paddingBottom
    };
}

const spacer = (rowCount: number) => `calc(var(--stock-row-height) * ${rowCount})`;

describe('WindowedRows', () => {
    beforeEach(() => {
        scrollY = 0;
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
            () => ({ top: listOffset - scrollY }) as DOMRect
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders the rows on screen plus a margin, and reserves the height of the rest', () => {
        show();

        expect(rendered()).toEqual({
            first: 1,
            last: 10 + OVERSCAN,
            count: 16,
            above: spacer(0),
            below: spacer(TOTAL - 16)
        });
    });

    it('moves the window with the scroll position', () => {
        show();

        scrollTo(100 * ROW);

        expect(rendered()).toEqual({
            first: 101 - OVERSCAN,
            last: 110 + OVERSCAN,
            count: 22,
            above: spacer(94),
            below: spacer(TOTAL - 116)
        });
    });

    it('accounts for a list that starts below the top of the page', () => {
        show({ offset: 5 * ROW });

        expect(rendered().last).toBe(5 + OVERSCAN);

        scrollTo(105 * ROW);

        expect(rendered()).toMatchObject({ first: 101 - OVERSCAN, last: 110 + OVERSCAN });
    });

    it('fills a taller viewport after a resize', () => {
        show();
        scrollTo(100 * ROW);

        resizeTo(20 * ROW);

        expect(rendered()).toMatchObject({ first: 95, last: 126, below: spacer(TOTAL - 126) });
    });

    it('stops at the end of the list', () => {
        show();

        scrollTo(TOTAL * ROW);

        expect(rendered()).toMatchObject({
            first: TOTAL - OVERSCAN + 1,
            last: TOTAL,
            above: spacer(TOTAL - OVERSCAN),
            below: spacer(0)
        });
    });

    it('keeps the focused row mounted, in its own place, when it scrolls out of the window', () => {
        show();
        const link = screen.getByRole('link', { name: /^S3,/ });
        act(() => link.focus());

        scrollTo(100 * ROW);

        expect(link).toHaveFocus();
        expect(link).toBeInTheDocument();
        const list = screen.getByRole('list');
        expect(list.style.paddingTop).toBe(spacer(2));
        expect(list.querySelector<HTMLElement>('[role=presentation]')?.style.height).toBe(
            spacer(94 - 3)
        );
        expect(rendered()).toMatchObject({ first: 3, last: 116, count: 23 });

        fireEvent.blur(link);
        act(() => link.blur());

        expect(rendered()).toMatchObject({ first: 95, count: 22, above: spacer(94) });
    });
});
