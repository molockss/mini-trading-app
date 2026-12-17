'use client';

import type { Holding } from '@trading/core';
import { MICRO_SHARES, formatAed, formatPrice, formatQuantity, positionOf } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { ChangePill } from './ChangePill';

interface PositionCardProps {
    holding: Holding;
    price: number;
    previousClose: number;
}

export function PositionCard({ holding, price, previousClose }: PositionCardProps) {
    const position = positionOf(holding, price, previousClose);
    const t = useTranslate();

    return (
        <section className="rounded-lg border border-border bg-surface px-4 py-4 sm:px-6">
            <h2 className="text-[14px] leading-5 font-medium">{t('position.title')}</h2>
            <p dir="ltr" className="mt-2 w-fit text-[24px] leading-8 font-semibold tabular-nums">
                {formatPrice(position.value)}
            </p>
            <p dir="ltr" className="w-fit text-[14px] leading-5 text-text-weak tabular-nums">
                {t('currency.approx', { amount: formatAed(position.value) })}
            </p>
            <p className="mt-1 text-[12px] leading-4 text-text-weak tabular-nums">
                {t(
                    position.quantity === MICRO_SHARES ? 'position.summaryOne' : 'position.summary',
                    {
                        count: formatQuantity(position.quantity),
                        price: formatPrice(position.averageCost)
                    }
                )}
            </p>
            <dl className="mt-3">
                <div className="flex items-center justify-between gap-3 border-t border-border py-3">
                    <dt className="text-[14px] leading-5 text-text-weak">{t('position.today')}</dt>
                    <dd>
                        <ChangePill change={position.today} showAmount />
                    </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border py-3">
                    <dt className="text-[14px] leading-5 text-text-weak">{t('position.total')}</dt>
                    <dd>
                        <ChangePill change={position.total} showAmount />
                    </dd>
                </div>
            </dl>
            <p className="border-t border-border pt-3 text-[12px] leading-4 text-text-weak">
                {t('currency.rate')}
            </p>
        </section>
    );
}
