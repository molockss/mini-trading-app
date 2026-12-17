import type { StockStats } from '@trading/core';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@trading/core';

export function StatsGrid({ stats, previousClose }: { stats: StockStats; previousClose: number }) {
    const items = [
        ['Previous close', formatPrice(previousClose)],
        ['Volume', formatCompactNumber(stats.volume)],
        ['Market cap', formatCompactCurrency(stats.marketCap)]
    ] as const;

    return (
        <dl className="grid grid-cols-2 gap-x-6">
            {items.map(([label, value]) => (
                <div key={label} className="border-t border-border py-3">
                    <dt className="text-[12px] leading-4 text-text-weak">{label}</dt>
                    <dd className="text-[16px] leading-6 tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}
