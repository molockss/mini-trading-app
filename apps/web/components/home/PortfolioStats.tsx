'use client';

import type { PriceChange } from '@trading/core';
import { formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { useMarketSession } from '@/lib/useMarketSession';
import { ChangePill } from '../ChangePill';

interface PortfolioStatsProps {
    today: PriceChange;
    allTime: PriceChange;
    cost: number;
    count: number;
}

export function PortfolioStats({ today, allTime, cost, count }: PortfolioStatsProps) {
    const t = useTranslate();
    const closed = useMarketSession()?.status === 'closed';

    return (
        <dl className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] border-y border-border lg:grid-cols-[repeat(4,auto)]">
            <div className="border-e border-border py-3 pe-4 max-lg:hidden">
                <dt className="text-[12px] leading-4 text-text-weak">
                    {t(closed ? 'holdings.lastSessionColumn' : 'position.today')}
                </dt>
                <dd className="mt-1">
                    <ChangePill change={today} showAmount />
                </dd>
            </div>
            <div className="border-e border-border py-3 pe-4 lg:ps-4">
                <dt className="text-[12px] leading-4 text-text-weak">{t('portfolio.allTime')}</dt>
                <dd className="mt-1">
                    <ChangePill change={allTime} showAmount />
                </dd>
            </div>
            <div className="py-3 ps-4 lg:border-e lg:border-border lg:pe-4">
                <dt className="text-[12px] leading-4 text-text-weak">{t('portfolio.putIn')}</dt>
                <dd className="mt-1 text-[14px] leading-5 font-medium tabular-nums">
                    <span dir="ltr">{formatPrice(cost)}</span>
                </dd>
            </div>
            <div className="py-3 ps-4 max-lg:hidden">
                <dt className="text-[12px] leading-4 text-text-weak">{t('holdings.heading')}</dt>
                <dd className="mt-1 text-[14px] leading-5 font-medium tabular-nums">
                    {t('holdings.companies', { count })}
                </dd>
            </div>
        </dl>
    );
}
