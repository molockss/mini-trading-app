import type { StockSummary } from '@trading/core';
import { useLivePrice } from '@trading/core/react';
import { createContext, useContext } from 'react';

export const LiveRowsContext = createContext(true);

export function useRowPrice(stock: StockSummary): number {
    const live = useContext(LiveRowsContext);
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt }, live);
    return quote?.price ?? stock.price;
}
