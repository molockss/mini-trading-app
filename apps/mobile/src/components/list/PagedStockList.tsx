import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { stockRowHeight } from '@/lib/listLabels';
import type { ListPreset } from '@/lib/listPreset';
import { isSortable, listFilter } from '@/lib/listPreset';
import { useStockPages } from '@/lib/useStockPages';
import { Message } from '../States';
import { StockList } from '../StockList';
import { ListFooter } from './ListFooter';
import { ListToolbar } from './ListToolbar';

export function PagedStockList({ preset }: { preset: ListPreset }) {
    const t = useTranslate();
    const { fontScale } = useWindowDimensions();
    const list = useStockPages(listFilter(preset));
    const { refreshing, onRefresh } = useRefresh(list.refresh);

    return (
        <>
            <ListToolbar
                total={list.total}
                {...(isSortable(preset)
                    ? { sort: preset.sort, onSort: (sort) => router.setParams({ sort }) }
                    : {})}
            />
            <StockList
                stocks={list.stocks}
                failed={list.failed}
                onRetry={list.retry}
                refreshing={refreshing}
                onRefresh={onRefresh}
                rowHeight={stockRowHeight(fontScale)}
                onEndReached={list.loadMore}
                footer={
                    <ListFooter
                        loadingMore={list.loadingMore}
                        moreFailed={list.moreFailed}
                        onRetry={list.retryMore}
                        endCount={list.complete ? list.total : undefined}
                    />
                }
                empty={
                    preset.q ? (
                        <Message
                            title={t('list.noMatchesFor', { query: preset.q })}
                            description={t('discover.tryTicker')}
                        />
                    ) : (
                        <Message title={t('list.none')} />
                    )
                }
            />
        </>
    );
}
