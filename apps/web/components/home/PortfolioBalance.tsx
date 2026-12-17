'use client';

import type { Period, PriceChange } from '@trading/core';
import { DEFAULT_PERIOD, formatAed, formatPrice } from '@trading/core';
import { useConnectionStatus, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useMarketSession } from '@/lib/useMarketSession';
import { ChangePill } from '../ChangePill';
import { ConnectionStatus } from '../ConnectionStatus';
import { MarketSession } from '../MarketSession';

interface PortfolioBalanceProps {
    value: number;
    change?: PriceChange;
    period?: Period;
}

export function PortfolioBalance({
    value,
    change,
    period = DEFAULT_PERIOD
}: PortfolioBalanceProps) {
    const t = useTranslate();
    const stale = useConnectionStatus() === 'reconnecting';
    const closed = useMarketSession()?.status === 'closed';
    const today = t(closed ? 'market.atClose' : 'portfolio.today');

    return (
        <div>
            <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h1 className="text-[14px] leading-5 font-medium text-text-weak">
                    {t('portfolio.value')}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                    <MarketSession />
                    <ConnectionStatus />
                </div>
            </div>
            <p
                dir="ltr"
                className={cn(
                    'mt-1 w-fit font-display text-[40px] leading-12 font-semibold tracking-tight tabular-nums',
                    { 'text-text-weak': stale }
                )}
            >
                {formatPrice(value)}
            </p>
            <p dir="ltr" className="w-fit text-[14px] leading-5 text-text-weak tabular-nums">
                {t('currency.approx', { amount: formatAed(value) })}
            </p>
            {change ? (
                <ChangePill
                    change={change}
                    showAmount
                    suffix={period === '1D' ? today : t(`period.${period}.change`)}
                    className="mt-2"
                />
            ) : (
                <p className="mt-2 text-[14px] leading-5 text-text-weak">
                    {t('portfolio.nothingInvested')}
                </p>
            )}
        </div>
    );
}
