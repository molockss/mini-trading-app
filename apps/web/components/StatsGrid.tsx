'use client';

import type { StockStats } from '@trading/core';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';

export function StatsGrid({ stats, previousClose }: { stats: StockStats; previousClose: number }) {
    const t = useTranslate();
    const items = [
        [t('detail.previousClose'), formatPrice(previousClose)],
        [t('detail.volume'), formatCompactNumber(stats.volume)],
        [t('detail.marketCap'), formatCompactCurrency(stats.marketCap)]
    ] as const;

    return (
        <dl className="grid grid-cols-2 gap-x-6">
            {items.map(([label, value]) => (
                <div key={label} className="border-t border-border py-3">
                    <dt className="text-[12px] leading-4 text-text-weak">{label}</dt>
                    <dd className="text-[16px] leading-6 tabular-nums">
                        <span dir="ltr">{value}</span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}
