'use client';

import type { Period, PriceChange } from '@trading/core';
import { DEFAULT_PERIOD, formatAed, formatPrice } from '@trading/core';
import { useConnectionStatus, useLocale, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { sessionClock } from '@/lib/sessionClock';
import { useCurrentMinute } from '@/lib/useCurrentMinute';
import { useMarketSession } from '@/lib/useMarketSession';
import { ChangePill } from '../ChangePill';
import { StatusChips } from '../StatusChips';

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
    const market = useMarketSession();
    const minute = useCurrentMinute();
    const locale = useLocale();
    const closed = market?.status === 'closed';

    return (
        <div>
            <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h1 className="text-[14px] leading-5 font-medium text-text-weak">
                    {t('portfolio.value')}
                </h1>
                <StatusChips />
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
                    suffix={
                        closed && period === DEFAULT_PERIOD
                            ? t('market.atClose')
                            : t(`period.${period}.change`)
                    }
                    className="mt-2"
                />
            ) : (
                <p className="mt-2 text-[14px] leading-5 text-text-weak">
                    {t('portfolio.nothingInvested')}
                </p>
            )}
            {market && closed && (
                <p className="mt-1 min-h-5 text-[13px] leading-5 text-text-weak">
                    {minute !== undefined &&
                        t('portfolio.closedNote', {
                            time: sessionClock(locale, market.opensAt, minute)
                        })}
                </p>
            )}
        </div>
    );
}
