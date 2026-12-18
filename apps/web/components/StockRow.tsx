'use client';

import type { StockSummary } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { stockHref } from '@/lib/listPreset';
import { ChangePill } from './ChangePill';
import { LinkPending } from './LinkPending';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';
import { StarButton } from './StarButton';

export const STOCK_ROW_COLUMNS =
    'grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 lg:grid-cols-[minmax(0,1fr)_96px_120px_112px_44px] lg:gap-4';

export const STOCK_LIST_CARD =
    '-mx-4 border-y border-border bg-surface sm:mx-0 sm:rounded-lg sm:border';

export const STOCK_ROW_HEIGHT = '[--stock-row-height:4rem] lg:[--stock-row-height:3.5rem]';

interface StockRowProps {
    stock: StockSummary;
    position: number;
    listSize: number;
}

export function StockRow({ stock, position, listSize }: StockRowProps) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);
    const t = useTranslate();

    return (
        <li
            data-symbol={stock.symbol}
            aria-posinset={position}
            aria-setsize={listSize}
            className={`${STOCK_ROW_COLUMNS} relative h-(--stock-row-height) border-b border-border last:border-b-0 hover:bg-surface-sunken`}
        >
            <div className="flex min-w-0 items-center gap-3">
                <LogoTile symbol={stock.symbol} />
                <div className="min-w-0">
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
                        className="block truncate text-[16px] leading-6 outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring rtl:text-right"
                    >
                        {stock.name}
                        <LinkPending />
                    </Link>
                    <span className="block text-[12px] leading-4 text-text-weak">
                        {stock.symbol}
                    </span>
                </div>
            </div>
            <Sparkline
                points={stock.sparkline}
                direction={change.direction}
                className="w-12 max-[439px]:hidden sm:w-16 lg:justify-self-end"
            />
            <div className="flex min-w-22 flex-col items-end lg:contents">
                <PriceText
                    price={price}
                    className="text-[16px] leading-6 font-semibold lg:justify-self-end"
                />
                <ChangePill change={change} className="lg:hidden" />
                <ChangePill change={change} tinted className="max-lg:hidden lg:justify-self-end" />
            </div>
            <StarButton symbol={stock.symbol} name={stock.name} className="-me-2 lg:me-0" />
        </li>
    );
}
