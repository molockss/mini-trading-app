'use client';

import type { StockSummary } from '@trading/core';
import { useTranslate, useWatchlist } from '@trading/core/react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from './EmptyState';
import { StarIcon } from './icons';
import { SearchField } from './SearchField';
import { SegmentedTabs } from './SegmentedTabs';
import { StockListSkeleton } from './Skeleton';
import { STOCK_ROW_COLUMNS, StockRow } from './StockRow';

type View = 'all' | 'watchlist';

export function StockList({ stocks }: { stocks: StockSummary[] }) {
    const params = useSearchParams();
    const view: View = params.get('view') === 'watchlist' ? 'watchlist' : 'all';
    const [query, setQuery] = useState('');
    const { symbols, hydrated } = useWatchlist();
    const waiting = view === 'watchlist' && !hydrated;
    const t = useTranslate();

    const setView = (next: View) => {
        const updated = new URLSearchParams(params);
        if (next === 'watchlist') updated.set('view', 'watchlist');
        else updated.delete('view');
        const search = updated.toString();
        window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
    };

    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    const inView =
        view === 'watchlist' ? symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []) : stocks;
    const term = query.trim().toLowerCase();
    const visible = term
        ? inView.filter(
              (stock) =>
                  stock.name.toLowerCase().includes(term) ||
                  stock.symbol.toLowerCase().includes(term)
          )
        : inView;

    return (
        <>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SegmentedTabs
                    label={t('list.shown')}
                    value={view}
                    onChange={setView}
                    options={[
                        { value: 'all', label: t('list.tabAll') },
                        {
                            value: 'watchlist',
                            label: t('nav.watchlist'),
                            count: symbols.filter((symbol) => bySymbol.has(symbol)).length
                        }
                    ]}
                    className="sm:w-70"
                />
                <SearchField value={query} onChange={setQuery} className="sm:w-70" />
            </div>

            <section
                aria-label={t(view === 'watchlist' ? 'nav.watchlist' : 'list.all')}
                className="-mx-4 border-y border-border bg-surface sm:mx-0 sm:rounded-lg sm:border"
            >
                {waiting && <StockListSkeleton rows={3} />}
                {!waiting && visible.length > 0 && (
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
                        <ul>
                            {visible.map((stock) => (
                                <StockRow key={stock.symbol} stock={stock} />
                            ))}
                        </ul>
                    </>
                )}
                {!waiting && visible.length === 0 && term && (
                    <EmptyState
                        title={t('list.noMatches')}
                        description={t('list.noMatchesFor', { query: query.trim() })}
                        actionLabel={t('list.clearSearch')}
                        onAction={() => setQuery('')}
                    />
                )}
                {!waiting && visible.length === 0 && !term && (
                    <EmptyState
                        icon={<StarIcon />}
                        title={t('watchlist.emptyTitle')}
                        description={t('watchlist.emptyBody')}
                        actionLabel={t('watchlist.browse')}
                        onAction={() => setView('all')}
                    />
                )}
            </section>
        </>
    );
}
