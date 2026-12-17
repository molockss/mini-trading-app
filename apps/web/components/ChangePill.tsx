'use client';

import type { PriceChange } from '@trading/core';
import { describeChange, formatChangeAmount, formatPercent } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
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

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-[14px] leading-5 font-medium whitespace-nowrap tabular-nums',
                {
                    'text-positive': direction === 'up',
                    'text-negative': direction === 'down',
                    'text-text-weak': direction === 'flat',
                    'rounded-full px-2 py-0.5': tinted,
                    'bg-positive-subtle': tinted && direction === 'up',
                    'bg-negative-subtle': tinted && direction === 'down',
                    'bg-surface-sunken': tinted && direction === 'flat'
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
