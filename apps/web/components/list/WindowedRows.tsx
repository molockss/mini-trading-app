'use client';

import type { StockSummary } from '@trading/core';
import { useEffect, useRef } from 'react';
import { useWindowRange } from '@/lib/useWindowRange';
import { STOCK_ROW_HEIGHT, StockRow } from '../StockRow';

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

export function WindowedRows({ stocks, listSize, more }: WindowedRowsProps) {
    const listRef = useRef<HTMLUListElement>(null);
    const { start, end } = useWindowRange(listRef, stocks.length);
    const wantsMore = more?.available === true && end >= stocks.length - LOAD_AHEAD_ROWS;
    const loadMore = more?.run;

    useEffect(() => {
        if (wantsMore) loadMore?.();
    }, [wantsMore, loadMore]);

    return (
        <ul
            ref={listRef}
            className={STOCK_ROW_HEIGHT}
            style={{
                paddingTop: `calc(var(--stock-row-height) * ${start})`,
                paddingBottom: `calc(var(--stock-row-height) * ${stocks.length - end})`
            }}
        >
            {stocks.slice(start, end).map((stock, offset) => (
                <StockRow
                    key={stock.symbol}
                    stock={stock}
                    position={start + offset + 1}
                    listSize={listSize}
                />
            ))}
        </ul>
    );
}
