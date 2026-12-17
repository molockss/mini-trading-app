import type { Holding } from '@trading/core';
import { formatPrice, positionOf } from '@trading/core';
import { ChangePill } from './ChangePill';

interface PositionCardProps {
    holding: Holding;
    price: number;
    previousClose: number;
}

export function PositionCard({ holding, price, previousClose }: PositionCardProps) {
    const position = positionOf(holding, price, previousClose);

    return (
        <section className="rounded-lg border border-border bg-surface px-4 py-4 sm:px-6">
            <h2 className="text-[14px] leading-5 font-medium">Your position</h2>
            <p className="mt-2 text-[24px] leading-8 font-semibold tabular-nums">
                {formatPrice(position.value)}
            </p>
            <p className="text-[12px] leading-4 text-text-weak tabular-nums">
                {position.shares} shares at an average of {formatPrice(position.averageCost)}
            </p>
            <dl className="mt-3">
                <div className="flex items-center justify-between gap-3 border-t border-border py-3">
                    <dt className="text-[14px] leading-5 text-text-weak">Today&apos;s return</dt>
                    <dd>
                        <ChangePill change={position.today} showAmount />
                    </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                    <dt className="text-[14px] leading-5 text-text-weak">Total return</dt>
                    <dd>
                        <ChangePill change={position.total} showAmount />
                    </dd>
                </div>
            </dl>
        </section>
    );
}
