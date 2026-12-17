import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useMarketClient } from './MarketProvider';
import { isShallow } from './pagedRefetch';

export function useResync(callback: () => void) {
    const client = useMarketClient();

    useEffect(() => client.onResync(callback), [client, callback]);
}

export function useRefetchOnResync() {
    const client = useMarketClient();
    const queryClient = useQueryClient();

    useEffect(
        () => client.onResync(() => void queryClient.invalidateQueries({ predicate: isShallow })),
        [client, queryClient]
    );
}
