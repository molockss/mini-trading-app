import { useQuery } from '@tanstack/react-query';
import type { StockSummary } from '@trading/core';
import { stocksQuery, useMarketClient } from '@trading/core/react';
import type { ReactElement } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Message, SkeletonRows } from './States';
import { StockRow } from './StockRow';

interface StockListProps {
    select?: (stocks: StockSummary[]) => StockSummary[];
    waiting?: boolean;
    header?: (stocks: StockSummary[]) => ReactElement;
    renderRow?: (stock: StockSummary) => ReactElement;
    empty: ReactElement;
}

export function StockList({ select, waiting, header, renderRow, empty }: StockListProps) {
    const palette = useTheme();
    const { api } = useMarketClient();
    const stocks = useQuery(stocksQuery(api));

    if (stocks.isPending || waiting) return <SkeletonRows />;
    if (stocks.isError) {
        return (
            <Message
                title="We couldn't load prices."
                description="Check that the market server is running and reachable from this device."
                actionLabel="Try again"
                onAction={() => void stocks.refetch()}
            />
        );
    }

    const visible = select ? select(stocks.data) : stocks.data;

    return (
        <FlatList
            data={visible}
            keyExtractor={(stock) => stock.symbol}
            renderItem={({ item }) => renderRow?.(item) ?? <StockRow stock={item} />}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={header?.(stocks.data)}
            ListEmptyComponent={empty}
            refreshControl={
                <RefreshControl
                    refreshing={stocks.isRefetching}
                    onRefresh={() => void stocks.refetch()}
                    tintColor={palette.textWeak}
                />
            }
        />
    );
}
