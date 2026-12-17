'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useMarketOverview } from '@/lib/useMarketOverview';
import { StockRowList } from '../StockRowList';

export function SuggestedStocks({ className }: { className?: string }) {
    const t = useTranslate();
    const suggested = useMarketOverview().data?.mostActive ?? [];
    const title = t('discover.suggested');

    if (suggested.length === 0) return null;

    return (
        <div className={cn('min-w-0', className)}>
            <h3 className="mb-2 text-[13px] leading-5 font-medium text-text-weak">{title}</h3>
            <StockRowList stocks={suggested} label={title} />
        </div>
    );
}
