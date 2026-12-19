'use client';

import { DEFAULT_SORT, formatCount, isSortable, listFilter, listTitle } from '@trading/core';
import type { ListPreset, StockSort } from '@trading/core';
import { useStockPages, useTranslate } from '@trading/core/react';
import { DISCOVER_PATH, listHref } from '@/lib/listPreset';
import { replaceSearchParam } from '@/lib/searchParams';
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
    const sortable = isSortable(preset);

    const setSort = (sort: StockSort) =>
        replaceSearchParam('sort', sort === DEFAULT_SORT ? '' : sort);

    return (
        <>
            <ListHeader title={title} count={listed ? t('list.count', { count }) : undefined}>
                {sortable && (
                    <SortSelect value={preset.sort} onChange={setSort} className="lg:hidden" />
                )}
            </ListHeader>
            <StockTable
                label={title}
                source={list}
                listSize={list.total}
                resetKey={JSON.stringify(filter)}
                sort={sortable ? { value: preset.sort, onChange: setSort } : undefined}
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
                            actionLabel={
                                list.suggestion
                                    ? t('discover.didYouMean', { name: list.suggestion })
                                    : t('nav.markets')
                            }
                            action={
                                list.suggestion ? listHref({ q: list.suggestion }) : DISCOVER_PATH
                            }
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
