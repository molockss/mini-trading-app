'use client';

import { useTranslate } from '@trading/core/react';
import { StockListSkeleton } from '../Skeleton';

const PENDING_ROWS = 3;

interface SearchStatusProps {
    query: string;
    pending: boolean;
    failed: boolean;
    empty: boolean;
    suggestion?: string | undefined;
    onRetry: () => void;
    onSuggest: (name: string) => void;
}

export function SearchStatus({
    query,
    pending,
    failed,
    empty,
    suggestion,
    onRetry,
    onSuggest
}: SearchStatusProps) {
    const t = useTranslate();

    if (failed) {
        return (
            <div role="alert" className="flex flex-col items-center gap-1 px-4 py-6 text-center">
                <p>{t('discover.searchFailed')}</p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="min-h-11 rounded-md px-3 text-[14px] leading-5 font-medium text-primary"
                >
                    {t('error.retry')}
                </button>
            </div>
        );
    }
    if (pending) return <StockListSkeleton rows={PENDING_ROWS} />;
    if (!empty) return null;

    return (
        <div role="status" className="px-4 py-8 text-center">
            <p className="font-medium">{t('list.noMatchesFor', { query })}</p>
            {suggestion ? (
                <button
                    type="button"
                    onClick={() => onSuggest(suggestion)}
                    className="mt-1 min-h-11 rounded-md px-3 text-[14px] leading-5 font-medium text-primary"
                >
                    {t('discover.didYouMean', { name: suggestion })}
                </button>
            ) : (
                <p className="mt-1 text-[14px] leading-5 text-text-weak">
                    {t('discover.tryTicker')}
                </p>
            )}
        </div>
    );
}
