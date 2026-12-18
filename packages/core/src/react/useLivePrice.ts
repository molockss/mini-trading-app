import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { LiveQuote } from '../stores/quoteStore';
import { latestQuote } from '../stores/quoteStore';
import { useMarketClient } from './MarketProvider';

const noServerQuote = () => undefined;

export function useLivePrice(
    symbol: string,
    initial?: LiveQuote,
    enabled = true
): LiveQuote | undefined {
    const { quotes, socket } = useMarketClient();

    useEffect(() => {
        if (enabled) return socket.subscribe(symbol);
    }, [socket, symbol, enabled]);

    const subscribe = useCallback(
        (listener: () => void) => quotes.subscribe(symbol, listener),
        [quotes, symbol]
    );
    const live = useSyncExternalStore(subscribe, () => quotes.get(symbol), noServerQuote);

    return latestQuote(live, initial);
}
