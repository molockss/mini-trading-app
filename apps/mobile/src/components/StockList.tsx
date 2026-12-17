import type { StockSummary } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { ReactElement } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Message, SkeletonRows } from './States';
import { StockRow } from './StockRow';

interface StockListProps {
    stocks: readonly StockSummary[] | undefined;
    failed: boolean;
    onRetry: () => void;
    refreshing: boolean;
    onRefresh: () => void;
    empty: ReactElement;
    header?: ReactElement;
    footer?: ReactElement | undefined;
    renderRow?: (stock: StockSummary) => ReactElement;
    rowHeight?: number;
    onEndReached?: () => void;
}

const ROWS_PER_BATCH = 12;
const SCREENS_KEPT_MOUNTED = 7;
const SCREENS_BEFORE_END = 2;

export function StockList({
    stocks,
    failed,
    onRetry,
    refreshing,
    onRefresh,
    empty,
    header,
    footer,
    renderRow,
    rowHeight,
    onEndReached
}: StockListProps) {
    const palette = useTheme();
    const t = useTranslate();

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
        <FlatList
            data={stocks}
            keyExtractor={(stock) => stock.symbol}
            renderItem={({ item }) => renderRow?.(item) ?? <StockRow stock={item} />}
            getItemLayout={
                rowHeight
                    ? (_data, index) => ({ length: rowHeight, offset: rowHeight * index, index })
                    : undefined
            }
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
    );
}
