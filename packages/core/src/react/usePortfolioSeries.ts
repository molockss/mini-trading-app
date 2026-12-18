import { keepPreviousData, useQueries } from '@tanstack/react-query';
import type { Holding, Period } from '../contracts';
import { portfolioSeries } from '../portfolioSeries';
import { useMarketClient } from './MarketProvider';
import { historyQuery } from '../queries';

export function usePortfolioSeries(
    holdings: readonly Holding[],
    period: Period,
    liveValue: number,
    previousCloseValue?: number
) {
    const { api } = useMarketClient();
    const histories = useQueries({
        queries: holdings.map((holding) => ({
            ...historyQuery(api, holding.symbol, period),
            placeholderData: keepPreviousData
        }))
    });
    const loaded = histories.flatMap((history) => (history.data ? [history.data] : []));
    const series = portfolioSeries(holdings, loaded, liveValue, previousCloseValue);

    return {
        series,
        isSwitchingPeriod: series !== undefined && series.period !== period,
        failed: histories.some((history) => history.isError),
        retry: () => histories.forEach((history) => void history.refetch())
    };
}
