'use client';

import type { StockSummary } from '@trading/core';
import {
    describeChange,
    formatCompactCurrency,
    formatCompactNumber,
    formatPrice,
    priceChange
} from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { stockHref } from '@/lib/listPreset';
import { useStale } from '@/lib/useStaleNotice';
import { ChangePill } from './ChangePill';
import { LinkPending } from './LinkPending';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';
import { StarButton } from './StarButton';

export const STOCK_ROW_COLUMNS =
    'grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 lg:grid-cols-[minmax(0,1fr)_96px_120px_112px_44px] lg:gap-4';

export const STOCK_TABLE_COLUMNS =
    'grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 lg:grid-cols-[minmax(0,1fr)_80px_104px_96px_112px_96px_44px] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_96px_112px_104px_120px_104px_44px]';

export const STOCK_LIST_CARD =
    '-mx-4 border-y border-border bg-surface sm:mx-0 sm:rounded-lg sm:border';

export const STOCK_ROW_HEIGHT = '[--stock-row-height:4rem] lg:[--stock-row-height:3.5rem]';

export const STOCK_TABLE_ROW_HEIGHT = '[--stock-row-height:4rem] lg:[--stock-row-height:3rem]';

interface StockRowProps {
    stock: StockSummary;
    position: number;
    listSize: number;
    table?: boolean;
}

export function StockRow({ stock, position, listSize, table = false }: StockRowProps) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);
    const t = useTranslate();
    const stale = useStale();

    return (
        <li
            data-symbol={stock.symbol}
            aria-posinset={position}
            aria-setsize={listSize}
            className={cn(
                table ? STOCK_TABLE_COLUMNS : STOCK_ROW_COLUMNS,
                'relative h-(--stock-row-height) border-b border-border last:border-b-0 hover:bg-surface-sunken'
            )}
        >
            <div className={cn('min-w-0', { 'lg:flex lg:items-baseline lg:gap-2': table })}>
                <Link
                    href={stockHref(stock.symbol)}
                    title={stock.name}
                    aria-label={t('list.rowLabel', {
                        name: stock.name,
                        symbol: stock.symbol,
                        price: formatPrice(price),
                        change: describeChange(change, t)
                    })}
                    dir="ltr"
                    className={cn(
                        'block truncate text-[16px] leading-6 outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring rtl:text-right',
                        { 'lg:min-w-0 lg:scroll-mt-28 lg:font-medium': table }
                    )}
                >
                    {stock.name}
                    <LinkPending />
                </Link>
                <span
                    className={cn('block text-[12px] leading-4 text-text-weak', {
                        'lg:shrink-0 lg:text-[13px]': table
                    })}
                >
                    {stock.symbol}
                </span>
            </div>
            <Sparkline
                points={stock.sparkline}
                direction={change.direction}
                stale={stale}
                className="w-12 max-[359px]:hidden sm:w-16 lg:justify-self-end"
            />
            <div className="flex min-w-22 flex-col items-end lg:contents">
                <PriceText
                    price={price}
                    className="text-[16px] leading-6 font-semibold lg:justify-self-end"
                />
                <ChangePill change={change} className="lg:hidden" />
                <ChangePill change={change} tinted className="max-lg:hidden lg:justify-self-end" />
            </div>
            {table && (
                <>
                    <span
                        dir="ltr"
                        className="text-[14px] leading-5 tabular-nums max-lg:hidden lg:justify-self-end"
                    >
                        {formatCompactCurrency(stock.marketCap)}
                    </span>
                    <span
                        dir="ltr"
                        className="text-[14px] leading-5 tabular-nums max-lg:hidden lg:justify-self-end"
                    >
                        {formatCompactNumber(stock.volume)}
                    </span>
                </>
            )}
            <StarButton symbol={stock.symbol} name={stock.name} className="-me-2 lg:me-0" />
        </li>
    );
}
