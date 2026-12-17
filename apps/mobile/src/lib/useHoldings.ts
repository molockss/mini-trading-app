import { useQuery } from '@tanstack/react-query';
import type { Holding } from '@trading/core';
import { portfolioQuery, useMarketClient } from '@trading/core/react';
import { useNewInvestor } from './newInvestor';

const NONE: Holding[] = [];

export function useHoldings() {
    const { api } = useMarketClient();
    const preview = useNewInvestor();
    const portfolio = useQuery(portfolioQuery(api));

    return {
        holdings: preview ? NONE : (portfolio.data?.holdings ?? NONE),
        ready: preview || portfolio.data !== undefined,
        failed: !preview && portfolio.isError,
        refetch: () => portfolio.refetch()
    };
}
