'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Portfolio, StockSummary } from '@trading/core';
import { DEFAULT_PERIOD, listedHoldings, portfolioCost } from '@trading/core';
import {
    portfolioQuery,
    stocksBySymbolQuery,
    useMarketClient,
    usePortfolio,
    usePortfolioSeries
} from '@trading/core/react';
import { usePeriodParam } from '@/lib/usePeriodParam';
import { WatchlistPreview } from '../discover/WatchlistPreview';
import { HoldingsList } from '../HoldingsList';
import { NewInvestorHome } from './NewInvestorHome';
import { PortfolioBalance } from './PortfolioBalance';
import { PortfolioChart } from './PortfolioChart';
import { PortfolioStats } from './PortfolioStats';

interface PortfolioHomeProps {
    portfolio: Portfolio;
    stocks: StockSummary[];
    watchlistSize?: number;
}

export function PortfolioHome({ portfolio, stocks, watchlistSize = 0 }: PortfolioHomeProps) {
    const { api } = useMarketClient();
    const { holdings } = useQuery({ ...portfolioQuery(api), initialData: portfolio }).data;
    const held = useQuery({
        ...stocksBySymbolQuery(
            api,
            holdings.map((holding) => holding.symbol)
        ),
        initialData: stocks,
        placeholderData: keepPreviousData
    }).data;
    const listed = listedHoldings(holdings, held);
    const { value, today, allTime } = usePortfolio(listed, held);
    const [period, setPeriod] = usePeriodParam();
    const chart = usePortfolioSeries(listed, period, value, value - today.amount);

    if (listed.length === 0) {
        return <NewInvestorHome />;
    }

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
            <div className="flex min-w-0 flex-col gap-4">
                <PortfolioBalance
                    value={value}
                    change={chart.series?.change ?? today}
                    period={chart.series?.period ?? DEFAULT_PERIOD}
                />
                <PortfolioChart
                    series={chart.series}
                    period={period}
                    onPeriodChange={setPeriod}
                    switching={chart.isSwitchingPeriod}
                    failed={chart.failed}
                    onRetry={chart.retry}
                />
                <PortfolioStats allTime={allTime} cost={portfolioCost(listed)} />
                <div className="mt-4 max-lg:hidden">
                    <WatchlistPreview expectedSize={watchlistSize} />
                </div>
            </div>
            <HoldingsList stocks={held} holdings={listed} />
        </div>
    );
}
