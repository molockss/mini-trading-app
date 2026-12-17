import type { StockStats } from '@trading/core';
import { formatCompactCurrency, formatCompactNumber, formatPrice } from '@trading/core';

export function StatsGrid({ stats }: { stats: StockStats }) {
    const items = [
        ['Open', formatPrice(stats.open)],
        ['Volume', formatCompactNumber(stats.volume)],
        ['Day high', formatPrice(stats.dayHigh)],
        ['Day low', formatPrice(stats.dayLow)],
        ['52-week high', formatPrice(stats.yearHigh)],
        ['52-week low', formatPrice(stats.yearLow)],
        ['Market cap', formatCompactCurrency(stats.marketCap)]
    ] as const;

    return (
        <dl className="grid grid-cols-2 gap-x-6">
            {items.map(([label, value]) => (
                <div key={label} className="border-b border-border py-3">
                    <dt className="text-[12px] leading-4 text-text-weak">{label}</dt>
                    <dd className="text-[16px] leading-6 tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}
