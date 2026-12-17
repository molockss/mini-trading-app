'use client';

import { formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';

interface RangeBarProps {
    label: string;
    low: number;
    high: number;
    current: number;
}

export function RangeBar({ label, low, high, current }: RangeBarProps) {
    const floor = Math.min(low, current);
    const ceiling = Math.max(high, current);
    const t = useTranslate();
    const position = ceiling === floor ? 50 : ((current - floor) / (ceiling - floor)) * 100;

    return (
        <div
            role="img"
            aria-label={t('detail.rangeLabel', {
                label,
                low: formatPrice(floor),
                high: formatPrice(ceiling),
                now: formatPrice(current)
            })}
            dir="ltr"
            className="py-3"
        >
            <div className="flex items-baseline justify-between text-[12px] leading-4 text-text-weak">
                <span className="tabular-nums">{formatPrice(floor)}</span>
                <span>{label}</span>
                <span className="tabular-nums">{formatPrice(ceiling)}</span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-surface-sunken">
                <span
                    style={{ width: `${position}%` }}
                    className="absolute inset-y-0 left-0 rounded-full bg-primary/30 transition-[width] duration-500"
                />
                <span
                    style={{ left: `${position}%` }}
                    className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-primary transition-[left] duration-500"
                />
            </div>
        </div>
    );
}
