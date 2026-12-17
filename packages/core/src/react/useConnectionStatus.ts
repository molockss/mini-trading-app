import { useSyncExternalStore } from 'react';
import type { ConnectionStatus } from '../socket/marketSocket';
import { useMarketClient } from './MarketProvider';

const serverStatus = (): ConnectionStatus => 'idle';

export function useConnectionStatus(): ConnectionStatus {
    const { socket } = useMarketClient();
    return useSyncExternalStore(socket.subscribeStatus, socket.getStatus, serverStatus);
}
