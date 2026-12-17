import { useEffect, useSyncExternalStore } from 'react';
import type { Holding, StockSummary } from '../contracts';
import type { PortfolioSummary } from '../portfolio';
import { holdingsValue, listedHoldings, summarisePortfolio } from '../portfolio';
import { latestQuote } from '../stores/quoteStore';
import { useMarketClient } from './MarketProvider';

type Priced = Pick<StockSummary, 'symbol' | 'price' | 'previousClose' | 'updatedAt'>;

export function usePortfolio(
    holdings: readonly Holding[],
    stocks: readonly Priced[]
): PortfolioSummary {
    const { quotes, socket } = useMarketClient();
    const held = listedHoldings(holdings, stocks);
    const symbols = held.map((holding) => holding.symbol).join(',');

    useEffect(() => {
        const releases = symbols
            .split(',')
            .filter(Boolean)
            .map((symbol) => socket.subscribe(symbol));
        return () => releases.forEach((release) => release());
    }, [socket, symbols]);

    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
    const valueAt = (live: boolean) =>
        holdingsValue(held, (symbol) => {
            const stock = bySymbol.get(symbol);
            if (!stock) return undefined;
            if (!live) return stock.price;
            return latestQuote(quotes.get(symbol), { price: stock.price, ts: stock.updatedAt })!
                .price;
        });

    const value = useSyncExternalStore(
        quotes.subscribeAny,
        () => valueAt(true),
        () => valueAt(false)
    );

    return summarisePortfolio(held, stocks, value);
}
