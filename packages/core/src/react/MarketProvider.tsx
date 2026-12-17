import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { MarketClient } from '../client';

const MarketContext = createContext<MarketClient | null>(null);

export function MarketProvider({
    client,
    children
}: {
    client: MarketClient;
    children: ReactNode;
}) {
    return <MarketContext.Provider value={client}>{children}</MarketContext.Provider>;
}

export function useMarketClient(): MarketClient {
    const client = useContext(MarketContext);
    if (!client) throw new Error('useMarketClient must be used inside <MarketProvider>');
    return client;
}
