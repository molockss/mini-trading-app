import { isSortable, listFilter } from '@trading/core';
import type { ListPreset } from '@trading/core';
import { useStockPages, useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { stockRowHeight } from '@/lib/listLabels';
import { useLoadAtEnd } from '@/lib/useLoadAtEnd';
import { NoMatches } from '../search/NoMatches';
import { Message } from '../States';
import { StockList } from '../StockList';
import { ListFooter } from './ListFooter';
import { ListToolbar } from './ListToolbar';

export function PagedStockList({ preset }: { preset: ListPreset }) {
    const t = useTranslate();
    const { fontScale } = useWindowDimensions();
    const list = useStockPages(listFilter(preset));
    const { refreshing, onRefresh } = useRefresh(list.refresh);
    const onEndReached = useLoadAtEnd(
        list.canLoadMore && !list.switching,
        list.loadMore,
        JSON.stringify(listFilter(preset))
    );

    return (
        <>
            <ListToolbar
                total={list.waiting ? undefined : list.total}
                {...(isSortable(preset)
                    ? { sort: preset.sort, onSort: (sort) => router.setParams({ sort }) }
                    : {})}
            />
            <StockList
                stocks={list.waiting ? undefined : list.stocks}
                failed={list.failed}
                onRetry={list.retry}
                refreshing={refreshing}
                onRefresh={onRefresh}
                rowHeight={stockRowHeight(fontScale)}
                onEndReached={onEndReached}
                footer={
                    <ListFooter
                        loadingMore={list.loadingMore}
                        moreFailed={list.stalled}
                        onRetry={list.retry}
                        endCount={list.complete ? list.total : undefined}
                    />
                }
                empty={
                    preset.q ? (
                        <NoMatches
                            query={preset.q}
                            suggestion={list.suggestion}
                            onSuggest={(q) => router.setParams({ q })}
                        />
                    ) : (
                        <Message title={t('list.none')} />
                    )
                }
            />
        </>
    );
}
