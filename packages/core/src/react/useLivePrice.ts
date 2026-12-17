import { useEffect, useSyncExternalStore } from 'react';
import type { LiveQuote } from '../stores/quoteStore';
import { latestQuote } from '../stores/quoteStore';
import { useMarketClient } from './MarketProvider';

const noServerQuote = () => undefined;

export function useLivePrice(symbol: string, initial?: LiveQuote): LiveQuote | undefined {
    const { quotes, socket } = useMarketClient();

    useEffect(() => socket.subscribe(symbol), [socket, symbol]);

    const live = useSyncExternalStore(
        (listener) => quotes.subscribe(symbol, listener),
        () => quotes.get(symbol),
        noServerQuote
    );

    return latestQuote(live, initial);
}
