import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { isShallow } from '../pagedRefetch';
import { useMarketClient } from './MarketProvider';

export function useRefetchOnResync() {
    const client = useMarketClient();
    const queryClient = useQueryClient();

    useEffect(
        () => client.onResync(() => void queryClient.invalidateQueries({ predicate: isShallow })),
        [client, queryClient]
    );
}
