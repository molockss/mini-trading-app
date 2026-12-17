import { useRefresh } from '@/lib/hooks';
import { useWatchedStocks } from '@/lib/useWatchedStocks';
import { StockList } from '../StockList';
import { WatchlistEmpty } from './WatchlistEmpty';

export function WatchedStockList() {
    const watched = useWatchedStocks();
    const { refreshing, onRefresh } = useRefresh(watched.refetch);

    return (
        <StockList
            stocks={watched.stocks}
            failed={watched.failed}
            onRetry={() => void watched.refetch()}
            refreshing={refreshing}
            onRefresh={onRefresh}
            empty={<WatchlistEmpty />}
        />
    );
}
