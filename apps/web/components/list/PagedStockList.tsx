'use client';

import type { StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { formatCount } from '@/lib/formatCount';
import type { ListPreset } from '@/lib/listPreset';
import { DEFAULT_SORT, DISCOVER_PATH, listFilter, listTitle } from '@/lib/listPreset';
import { replaceSearchParam } from '@/lib/searchParams';
import { useStockPages } from '@/lib/useStockPages';
import { EmptyState } from '../EmptyState';
import { ListHeader } from './ListHeader';
import { SortSelect } from './SortSelect';
import { StockTable } from './StockTable';

export function PagedStockList({ preset }: { preset: ListPreset }) {
    const t = useTranslate();
    const filter = listFilter(preset);
    const list = useStockPages(filter);
    const title = listTitle(preset, t);
    const count = formatCount(list.total);
    const listed = !list.waiting && !list.failed && list.stocks.length > 0;

    const setSort = (sort: StockSort) =>
        replaceSearchParam('sort', sort === DEFAULT_SORT ? '' : sort);

    return (
        <>
            <ListHeader title={title} count={listed ? t('list.count', { count }) : undefined}>
                {!preset.q && <SortSelect value={preset.sort} onChange={setSort} />}
            </ListHeader>
            <StockTable
                label={title}
                source={list}
                listSize={list.total}
                resetKey={JSON.stringify(filter)}
                switching={list.switching}
                more={{
                    available: list.canLoadMore,
                    loading: list.loadingMore,
                    stalled: list.stalled,
                    run: list.loadMore
                }}
                empty={
                    preset.q ? (
                        <EmptyState
                            title={t('list.noMatchesFor', { query: preset.q })}
                            description={t('discover.tryTicker')}
                            actionLabel={t('nav.markets')}
                            action={DISCOVER_PATH}
                        />
                    ) : (
                        <p className="px-4 py-16 text-center text-text-weak">{t('list.none')}</p>
                    )
                }
            />
            {listed && list.complete && (
                <p className="py-4 text-center text-[13px] leading-5 text-text-weak tabular-nums">
                    {t('list.end', { count })}
                </p>
            )}
        </>
    );
}
