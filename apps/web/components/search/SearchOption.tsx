'use client';

import type { StockSummary } from '@trading/core';
import { priceChange } from '@trading/core';
import { useLivePrice } from '@trading/core/react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { stockHref } from '@/lib/listPreset';
import { ChangePill } from '../ChangePill';
import { LogoTile } from '../LogoTile';
import { PriceText } from '../PriceText';

interface SearchOptionProps {
    id: string;
    stock: StockSummary;
    selected: boolean;
    onOpen: (symbol: string) => void;
}

export function SearchOption({ id, stock, selected, onOpen }: SearchOptionProps) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;

    return (
        <Link
            id={id}
            role="option"
            aria-selected={selected}
            tabIndex={-1}
            href={stockHref(stock.symbol)}
            onClick={() => onOpen(stock.symbol)}
            className={cn(
                'flex h-14 items-center gap-3 px-4 -outline-offset-2 hover:bg-surface-sunken',
                { 'bg-surface-sunken': selected }
            )}
        >
            <LogoTile symbol={stock.symbol} className="size-9" />
            <span className="min-w-0 flex-1">
                <span className="block text-[16px] leading-6 font-semibold">{stock.symbol}</span>
                <span
                    dir="ltr"
                    className="block truncate text-[12px] leading-4 text-text-weak rtl:text-right"
                >
                    {stock.name}
                </span>
            </span>
            <span className="flex flex-col items-end">
                <PriceText price={price} className="text-[14px] leading-5 font-medium" />
                <ChangePill
                    change={priceChange(price, stock.previousClose)}
                    className="text-[12px] leading-4"
                />
            </span>
        </Link>
    );
}
