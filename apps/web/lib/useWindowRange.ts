'use client';

import type { RefObject } from 'react';
import { useEffect, useState } from 'react';

const OVERSCAN_ROWS = 6;
const FIRST_PAINT_ROWS = 20;
const FALLBACK_ROW_HEIGHT = 64;

interface RowRange {
    start: number;
    end: number;
}

function rowsNearViewport(list: HTMLElement, count: number): RowRange {
    const rowHeight =
        list.querySelector<HTMLElement>('li[aria-posinset]')?.offsetHeight || FALLBACK_ROW_HEIGHT;
    const listTop = list.getBoundingClientRect().top;
    const first = Math.floor(-listTop / rowHeight) - OVERSCAN_ROWS;
    const last = Math.ceil((window.innerHeight - listTop) / rowHeight) + OVERSCAN_ROWS;
    const start = Math.min(Math.max(first, 0), count);
    return { start, end: Math.min(Math.max(last, start), count) };
}

export function useWindowRange(listRef: RefObject<HTMLElement | null>, count: number): RowRange {
    const [range, setRange] = useState<RowRange>({ start: 0, end: FIRST_PAINT_ROWS });

    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const update = () => {
            const next = rowsNearViewport(list, count);
            setRange((current) =>
                current.start === next.start && current.end === next.end ? current : next
            );
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [listRef, count]);

    return { start: Math.min(range.start, count), end: Math.min(range.end, count) };
}
