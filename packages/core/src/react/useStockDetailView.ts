import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Period, StockDetail } from '../contracts';
import { stockDetailView } from '../stockDetail';
import { useMarketClient } from './MarketProvider';
import { historyQuery } from '../queries';
import { useLivePrice } from './useLivePrice';

export function useStockDetailView(stock: StockDetail, period: Period) {
    const { api } = useMarketClient();
    const history = useQuery({
        ...historyQuery(api, stock.symbol, period),
        placeholderData: keepPreviousData
    });
    const live = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });

    return { ...stockDetailView({ stock, live, period, history: history.data }), live, history };
}
