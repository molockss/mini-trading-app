'use client';

import type { StockSort } from '@trading/core';
import { STOCK_SORTS, stockSortSchema } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { MessageKey } from '@trading/translations';
import { ChevronIcon } from '../icons';

const LABELS: Record<StockSort, MessageKey> = {
    marketCap: 'discover.sortMarketCap',
    gain: 'discover.sortGain',
    drop: 'discover.sortDrop',
    active: 'discover.sortActive',
    name: 'discover.sortName'
};

interface SortSelectProps {
    value: StockSort;
    onChange: (sort: StockSort) => void;
}

export function SortSelect({ value, onChange }: SortSelectProps) {
    const t = useTranslate();
    const choose = (chosen: string) => {
        const sort = stockSortSchema.safeParse(chosen);
        if (sort.success) onChange(sort.data);
    };

    return (
        <label className="relative flex h-11 items-center gap-2 rounded-md border border-border bg-surface ps-3 text-[14px] leading-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring">
            <span className="text-text-weak">{t('discover.sort')}</span>
            <select
                value={value}
                onChange={(event) => choose(event.target.value)}
                className="h-full appearance-none bg-transparent pe-9 font-medium text-text outline-none"
            >
                {STOCK_SORTS.map((sort) => (
                    <option key={sort} value={sort}>
                        {t(LABELS[sort])}
                    </option>
                ))}
            </select>
            <ChevronIcon
                direction="down"
                width={16}
                height={16}
                className="pointer-events-none absolute end-3 text-text-weak"
            />
        </label>
    );
}
