'use client';

import type { StockSummary } from '@trading/core';
import type { FocusEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useWindowRange } from '@/lib/useWindowRange';
import { STOCK_TABLE_ROW_HEIGHT, StockRow } from '../StockRow';

const LOAD_AHEAD_ROWS = 10;

export interface LoadMore {
    available: boolean;
    run: () => void;
}

interface WindowedRowsProps {
    stocks: readonly StockSummary[];
    listSize: number;
    more?: LoadMore | undefined;
}

const rows = (count: number) => `calc(var(--stock-row-height) * ${count})`;

export function WindowedRows({ stocks, listSize, more }: WindowedRowsProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const { start, end } = useWindowRange(listRef, stocks.length);
    const [focusedSymbol, setFocusedSymbol] = useState<string>();
    const wantsMore = more?.available === true && end >= stocks.length - LOAD_AHEAD_ROWS;
    const loadMore = more?.run;

    useEffect(() => {
        if (wantsMore) loadMore?.();
    }, [wantsMore, loadMore]);

    const focused = focusedSymbol
        ? stocks.findIndex((stock) => stock.symbol === focusedSymbol)
        : -1;
    const keptAbove = focused >= 0 && focused < start;
    const keptBelow = focused >= end;
    const first = keptAbove ? focused : start;
    const last = keptBelow ? focused + 1 : end;
    const shown = [
        ...(keptAbove ? [focused] : []),
        ...stocks.slice(start, end).map((_, offset) => start + offset),
        ...(keptBelow ? [focused] : [])
    ];
    const trackFocus = (event: FocusEvent) =>
        setFocusedSymbol(event.target.closest('li')?.dataset.symbol);

    return (
        <ul
            ref={listRef}
            onFocus={trackFocus}
            onBlur={() => setFocusedSymbol(undefined)}
            className={STOCK_TABLE_ROW_HEIGHT}
            style={{
                paddingTop: rows(first),
                paddingBottom: rows(stocks.length - last)
            }}
        >
            {shown.flatMap((index, order) => {
                const stock = stocks[index];
                const skipped = index - (shown[order - 1] ?? index - 1) - 1;
                if (!stock) return [];
                return [
                    skipped > 0 && (
                        <li
                            key={`gap-before-${stock.symbol}`}
                            role="presentation"
                            aria-hidden="true"
                            style={{ height: rows(skipped) }}
                        />
                    ),
                    <StockRow
                        key={stock.symbol}
                        stock={stock}
                        position={index + 1}
                        listSize={listSize}
                        table
                    />
                ];
            })}
        </ul>
    );
}
