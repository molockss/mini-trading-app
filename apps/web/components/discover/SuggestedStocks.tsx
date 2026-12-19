'use client';

import { useMarketOverview, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useMarketSession } from '@/lib/useMarketSession';
import { StockRowList } from '../StockRowList';

interface SuggestedStocksProps {
    className?: string;
    listClassName?: string;
}

export function SuggestedStocks({ className, listClassName = '' }: SuggestedStocksProps) {
    const t = useTranslate();
    const suggested = useMarketOverview().data?.mostActive ?? [];
    const closed = useMarketSession()?.status === 'closed';
    const title = t(closed ? 'discover.suggestedClosed' : 'discover.suggested');

    if (suggested.length === 0) return null;

    return (
        <div className={cn('min-w-0', className)}>
            <h3 className="mb-2 text-[13px] leading-5 font-medium text-text-weak">{title}</h3>
            <StockRowList stocks={suggested} label={title} className={listClassName} />
        </div>
    );
}
