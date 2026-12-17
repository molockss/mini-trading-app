'use client';

import type { StockStats } from '@trading/core';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { ExplainTerm } from './ExplainTerm';

export function StatsGrid({ stats, previousClose }: { stats: StockStats; previousClose: number }) {
    const t = useTranslate();
    const items = [
        ['previousClose', formatPrice(previousClose)],
        ['volume', formatCompactNumber(stats.volume)],
        ['marketCap', formatCompactCurrency(stats.marketCap)]
    ] as const;

    return (
        <dl className="grid grid-cols-2 gap-x-6">
            {items.map(([term, value], index) => (
                <div key={term} className="relative border-t border-border py-3">
                    <dt>
                        <ExplainTerm
                            term={term}
                            label={t(`detail.${term}`)}
                            panelClassName={cn({
                                'start-0': index % 2 === 0,
                                'end-0': index % 2 === 1
                            })}
                        />
                    </dt>
                    <dd className="text-[16px] leading-6 tabular-nums">
                        <span dir="ltr">{value}</span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}
