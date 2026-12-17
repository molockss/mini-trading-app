import type { ReactNode } from 'react';
import { createContext, useContext, useEffect } from 'react';
import type { MarketClient } from '../client';

const MarketContext = createContext<MarketClient | null>(null);

export function MarketProvider({
    client,
    children
}: {
    client: MarketClient;
    children: ReactNode;
}) {
    useEffect(() => {
        void client.watchlist.hydrate();
        void client.recentSearches.hydrate();
    }, [client]);

    return <MarketContext.Provider value={client}>{children}</MarketContext.Provider>;
}

export function useMarketClient(): MarketClient {
    const client = useContext(MarketContext);
    if (!client) throw new Error('useMarketClient must be used inside <MarketProvider>');
    return client;
}
