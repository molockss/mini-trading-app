import { useSyncExternalStore } from 'react';
import { useMarketClient } from './MarketProvider';

const neverStale = (): number | null => null;

export function useStaleSince(): number | null {
    const { socket } = useMarketClient();
    return useSyncExternalStore(socket.subscribeStatus, socket.getStaleSince, neverStale);
}
