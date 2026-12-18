'use client';

import type { StockStats } from '@trading/core';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { ExplainTerm } from './ExplainTerm';

export function StatsGrid({ stats, previousClose }: { stats: StockStats; previousClose: number }) {
    const t = useTranslate();
    const items = [
        ['previousClose', formatPrice(previousClose)],
        ['volume', formatCompactNumber(stats.volume)],
        ['marketCap', formatCompactCurrency(stats.marketCap)]
    ] as const;

    return (
        <dl>
            {items.map(([term, value]) => (
                <div
                    key={term}
                    className="relative flex items-center justify-between gap-4 border-t border-border py-3"
                >
                    <dt>
                        <ExplainTerm
                            term={term}
                            label={t(`detail.${term}`)}
                            panelClassName="start-0"
                        />
                    </dt>
                    <dd dir="ltr" className="text-[16px] leading-6 tabular-nums">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}
