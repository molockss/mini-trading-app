'use client';

import type { PriceChange } from '@trading/core';
import { formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { ChangePill } from '../ChangePill';

export function PortfolioStats({ allTime, cost }: { allTime: PriceChange; cost: number }) {
    const t = useTranslate();

    return (
        <dl className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] border-y border-border">
            <div className="border-e border-border py-3 pe-4">
                <dt className="text-[12px] leading-4 text-text-weak">{t('portfolio.allTime')}</dt>
                <dd className="mt-1">
                    <ChangePill change={allTime} showAmount />
                </dd>
            </div>
            <div className="py-3 ps-4">
                <dt className="text-[12px] leading-4 text-text-weak">{t('portfolio.putIn')}</dt>
                <dd className="mt-1 text-[14px] leading-5 font-medium tabular-nums">
                    <span dir="ltr">{formatPrice(cost)}</span>
                </dd>
            </div>
        </dl>
    );
}
