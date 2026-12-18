import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { firstPageOnly } from '../pagedRefetch';
import { marketStatusQuery } from '../queries';
import { useMarketClient } from './MarketProvider';

export function useRefetchOnSessionChange() {
    const { api } = useMarketClient();
    const queryClient = useQueryClient();
    const { data } = useQuery(marketStatusQuery(api));
    const session = data && `${data.sessionDate}:${data.status}`;
    const seen = useRef(session);

    useEffect(() => {
        const previous = seen.current;
        seen.current = session;
        if (previous === undefined || session === undefined || previous === session) return;
        queryClient.setQueriesData({ queryKey: ['stocks', 'list'] }, firstPageOnly);
        void queryClient.invalidateQueries({ queryKey: ['stocks'] });
        void queryClient.invalidateQueries({ queryKey: ['markets'] });
        void queryClient.invalidateQueries({ queryKey: ['portfolio'] });
    }, [queryClient, session]);
}
