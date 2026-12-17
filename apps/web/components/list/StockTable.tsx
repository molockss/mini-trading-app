'use client';

import type { StockSummary } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ErrorState } from '../ErrorState';
import { StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD, STOCK_ROW_COLUMNS } from '../StockRow';
import type { LoadMore } from './WindowedRows';
import { WindowedRows } from './WindowedRows';

const LOADING_MORE_ROWS = 3;

export interface StockTableSource {
    stocks: readonly StockSummary[];
    waiting: boolean;
    failed: boolean;
    retrying: boolean;
    retry: () => void;
}

interface StockTableProps {
    label: string;
    source: StockTableSource;
    listSize: number;
    empty: ReactNode;
    resetKey?: string;
    switching?: boolean;
    more?: LoadMore & { loading: boolean; stalled: boolean };
    skeletonRows?: number;
}

export function StockTable({
    label,
    source,
    listSize,
    empty,
    resetKey,
    switching = false,
    more,
    skeletonRows
}: StockTableProps) {
    const t = useTranslate();
    const { stocks, waiting, failed } = source;
    const settled = !waiting && !failed;

    return (
        <section
            aria-label={label}
            aria-busy={switching}
            className={cn(STOCK_LIST_CARD, 'transition-opacity duration-150', {
                'opacity-50': switching
            })}
        >
            {waiting && <StockListSkeleton {...(skeletonRows ? { rows: skeletonRows } : {})} />}
            {failed && (
                <ErrorState
                    message={t('error.prices')}
                    onRetry={source.retry}
                    retrying={source.retrying}
                />
            )}
            {settled && stocks.length === 0 && empty}
            {settled && stocks.length > 0 && (
                <>
                    <div
                        aria-hidden="true"
                        className={`${STOCK_ROW_COLUMNS} hidden h-10 border-b border-border text-[12px] leading-4 text-text-weak lg:grid`}
                    >
                        <span>{t('list.name')}</span>
                        <span className="justify-self-end">{t('list.pastDay')}</span>
                        <span className="justify-self-end">{t('list.price')}</span>
                        <span className="justify-self-end">{t('list.change')}</span>
                        <span />
                    </div>
                    <WindowedRows key={resetKey} stocks={stocks} listSize={listSize} more={more} />
                    {more?.loading && <StockListSkeleton rows={LOADING_MORE_ROWS} more />}
                    {more?.stalled && (
                        <ErrorState
                            message={t('error.prices')}
                            onRetry={source.retry}
                            retrying={source.retrying}
                            className="border-t border-border py-6"
                        />
                    )}
                </>
            )}
        </section>
    );
}
