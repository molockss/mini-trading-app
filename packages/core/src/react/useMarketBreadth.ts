import { useEffect, useSyncExternalStore } from 'react';
import type { StockSummary } from '../contracts';
import { latestQuote } from '../stores/quoteStore';
import { useMarketClient } from './MarketProvider';

export interface MarketBreadth {
    rising: number;
    falling: number;
    unchanged: number;
}

type BreadthInput = Pick<StockSummary, 'symbol' | 'price' | 'previousClose' | 'updatedAt'>;

export function useMarketBreadth(stocks: readonly BreadthInput[]): MarketBreadth {
    const { quotes, socket } = useMarketClient();

    useEffect(() => {
        const releases = stocks.map((stock) => socket.subscribe(stock.symbol));
        return () => releases.forEach((release) => release());
    }, [socket, stocks]);

    const count = (live: boolean) => {
        let rising = 0;
        let falling = 0;
        for (const stock of stocks) {
            const initial = { price: stock.price, ts: stock.updatedAt };
            const price = live
                ? latestQuote(quotes.get(stock.symbol), initial)!.price
                : stock.price;
            if (price > stock.previousClose) rising += 1;
            else if (price < stock.previousClose) falling += 1;
        }
        return `${rising}:${falling}`;
    };

    const snapshot = useSyncExternalStore(
        quotes.subscribeAny,
        () => count(true),
        () => count(false)
    );
    const [rising = 0, falling = 0] = snapshot.split(':').map(Number);

    return { rising, falling, unchanged: stocks.length - rising - falling };
}
