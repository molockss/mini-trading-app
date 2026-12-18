import type { StockSummary } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { ReactElement } from 'react';
import { useCallback, useMemo } from 'react';
import type { ListRenderItem } from 'react-native';
import { FlatList, RefreshControl } from 'react-native';
import { useTheme } from '@/lib/theme';
import { LiveRows } from './LiveRows';
import { Message, SkeletonRows } from './States';
import { StockRow } from './StockRow';

interface StockListProps {
    stocks: readonly StockSummary[] | undefined;
    failed: boolean;
    onRetry: () => void;
    refreshing: boolean;
    onRefresh: () => void;
    empty?: ReactElement;
    header?: ReactElement;
    footer?: ReactElement | undefined;
    renderRow?: (stock: StockSummary) => ReactElement;
    rowHeight?: number;
    onEndReached?: () => void;
}

const ROWS_PER_BATCH = 12;
const SCREENS_KEPT_MOUNTED = 7;
const SCREENS_BEFORE_END = 2;

function symbolOf(stock: StockSummary): string {
    return stock.symbol;
}

function stockRow(stock: StockSummary): ReactElement {
    return <StockRow stock={stock} />;
}

export function StockList({
    stocks,
    failed,
    onRetry,
    refreshing,
    onRefresh,
    empty,
    header,
    footer,
    renderRow = stockRow,
    rowHeight,
    onEndReached
}: StockListProps) {
    const palette = useTheme();
    const t = useTranslate();
    const renderItem = useCallback<ListRenderItem<StockSummary>>(
        ({ item }) => renderRow(item),
        [renderRow]
    );
    const getItemLayout = useMemo(
        () =>
            rowHeight
                ? (_data: unknown, index: number) => ({
                      length: rowHeight,
                      offset: rowHeight * index,
                      index
                  })
                : undefined,
        [rowHeight]
    );

    if (!stocks && failed) {
        return (
            <Message
                title={t('error.prices')}
                description={t('error.serverHint')}
                actionLabel={t('error.retry')}
                onAction={onRetry}
            />
        );
    }
    if (!stocks) return <SkeletonRows />;

    return (
        <LiveRows>
            <FlatList
                data={stocks}
                keyExtractor={symbolOf}
                renderItem={renderItem}
                getItemLayout={getItemLayout}
                initialNumToRender={ROWS_PER_BATCH}
                maxToRenderPerBatch={ROWS_PER_BATCH}
                windowSize={SCREENS_KEPT_MOUNTED}
                onEndReached={onEndReached}
                onEndReachedThreshold={SCREENS_BEFORE_END}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                ListHeaderComponent={header}
                ListEmptyComponent={empty}
                ListFooterComponent={footer}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={palette.textWeak}
                    />
                }
            />
        </LiveRows>
    );
}
