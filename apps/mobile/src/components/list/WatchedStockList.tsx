import { suggestedStocks } from '@trading/core';
import { useMarketOverview, useWatchedStocks, useWatchlist } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { StarterSection } from '../StarterSection';
import { StockList } from '../StockList';
import { WatchlistEmpty } from './WatchlistEmpty';

const SHORT_WATCHLIST = 5;

export function WatchedStockList() {
    const { symbols } = useWatchlist();
    const watched = useWatchedStocks();
    const overview = useMarketOverview();
    const { refreshing, onRefresh } = useRefresh(watched.refetch);
    const short = symbols.length > 0 && symbols.length <= SHORT_WATCHLIST;

    return (
        <StockList
            stocks={watched.waiting || watched.failed ? undefined : watched.stocks}
            failed={watched.failed}
            onRetry={() => void watched.refetch()}
            refreshing={refreshing}
            onRefresh={onRefresh}
            empty={<WatchlistEmpty />}
            footer={
                short ? (
                    <View style={styles.more}>
                        <StarterSection stocks={suggestedStocks(overview.data, symbols)} />
                    </View>
                ) : undefined
            }
        />
    );
}

const styles = StyleSheet.create({
    more: { paddingTop: 16 }
});
