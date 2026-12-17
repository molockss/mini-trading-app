'use client';

import type { StockSummary } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { ChangePill } from './ChangePill';
import { LinkPending } from './LinkPending';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';
import { StarButton } from './StarButton';

export const STOCK_ROW_COLUMNS =
    'grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 lg:grid-cols-[minmax(0,1fr)_96px_120px_112px_44px] lg:gap-4';

export function StockRow({ stock }: { stock: StockSummary }) {
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);
    const t = useTranslate();

    return (
        <li
            className={`${STOCK_ROW_COLUMNS} relative h-16 border-b border-border last:border-b-0 hover:bg-surface-sunken lg:h-14`}
        >
            <div className="flex min-w-0 items-center gap-3">
                <LogoTile symbol={stock.symbol} />
                <div className="min-w-0">
                    <Link
                        href={`/stocks/${stock.symbol}`}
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
                className="w-10 max-[339px]:hidden min-[420px]:w-12 sm:w-16 lg:justify-self-end"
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
