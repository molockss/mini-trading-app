'use client';

import { useQuery } from '@tanstack/react-query';
import { marketOverviewQuery, useMarketClient } from '@trading/core/react';

export function useMarketOverview() {
    const { api } = useMarketClient();
    return useQuery(marketOverviewQuery(api));
}
