'use client';

import type { PriceChange } from '@trading/core';
import { describeChange, formatChangeAmount, formatPercent } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useStale } from '@/lib/useStaleNotice';
import { TriangleIcon } from './icons';

interface ChangePillProps {
    change: PriceChange;
    tinted?: boolean;
    showAmount?: boolean;
    suffix?: string;
    className?: string;
}

export function ChangePill({ change, tinted, showAmount, suffix, className }: ChangePillProps) {
    const { direction } = change;
    const percent = formatPercent(change.basisPoints);
    const t = useTranslate();
    const stale = useStale();

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-[14px] leading-5 font-medium whitespace-nowrap tabular-nums',
                {
                    'text-stale': stale,
                    'text-positive': !stale && direction === 'up',
                    'text-negative': !stale && direction === 'down',
                    'text-text-weak': !stale && direction === 'flat',
                    'rounded-full px-2 py-0.5': tinted,
                    'bg-positive-subtle': tinted && !stale && direction === 'up',
                    'bg-negative-subtle': tinted && !stale && direction === 'down',
                    'bg-surface-sunken': tinted && (stale || direction === 'flat')
                },
                className
            )}
        >
            {direction !== 'flat' && <TriangleIcon direction={direction} />}
            <span aria-hidden="true" dir="ltr">
                {showAmount ? `${formatChangeAmount(change.amount)} (${percent})` : percent}
            </span>
            <span className="sr-only">{describeChange(change, t)}</span>
            {suffix && <span className="font-normal text-text-weak">{suffix}</span>}
        </span>
    );
}
