import { useQuery } from '@tanstack/react-query';
import { marketOverviewQuery } from '../queries';
import { useMarketClient } from './MarketProvider';

export function useMarketOverview() {
    const { api } = useMarketClient();
    return useQuery(marketOverviewQuery(api));
}
