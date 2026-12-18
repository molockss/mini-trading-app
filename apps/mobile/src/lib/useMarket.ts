import { useQuery } from '@tanstack/react-query';
import type { MarketStatus } from '@trading/core';
import { marketStatusQuery, useMarketClient } from '@trading/core/react';

export function useMarket(): MarketStatus | undefined {
    const { api } = useMarketClient();
    return useQuery(marketStatusQuery(api)).data;
}
