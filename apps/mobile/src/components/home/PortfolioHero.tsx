import { useQuery } from '@tanstack/react-query';
import type { Holding, Period, StockSummary } from '@trading/core';
import { DEFAULT_PERIOD } from '@trading/core';
import {
    marketStatusQuery,
    useMarketClient,
    usePortfolio,
    usePortfolioSeries,
    useTranslate
} from '@trading/core/react';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { changePeriodLabel } from '@/lib/marketLabels';
import { useTheme } from '@/lib/theme';
import { ChangeText } from '../ChangeText';
import { PeriodSelector } from '../PeriodSelector';
import { PortfolioBalance } from './PortfolioBalance';
import { PortfolioChart } from './PortfolioChart';
import { PortfolioStats } from './PortfolioStats';

interface PortfolioHeroProps {
    holdings: readonly Holding[];
    stocks: readonly StockSummary[];
}

export function PortfolioHero({ holdings, stocks }: PortfolioHeroProps) {
    const palette = useTheme();
    const t = useTranslate();
    const { api } = useMarketClient();
    const market = useQuery(marketStatusQuery(api));
    const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
    const { value, today, allTime } = usePortfolio(holdings, stocks);
    const chart = usePortfolioSeries(holdings, period, value, value - today.amount);
    const shownPeriod = chart.series?.period ?? DEFAULT_PERIOD;
    const change = chart.series?.change ?? today;

    return (
        <View>
            <PortfolioBalance value={value}>
                <ChangeText
                    change={change}
                    palette={palette}
                    showAmount
                    suffix={changePeriodLabel(shownPeriod, market.data?.status === 'closed', t)}
                />
            </PortfolioBalance>
            <PortfolioChart chart={chart} />
            <View style={styles.periods}>
                <PeriodSelector value={period} onChange={setPeriod} emphasis />
            </View>
            <PortfolioStats holdings={holdings} allTime={allTime} />
        </View>
    );
}

const styles = StyleSheet.create({
    periods: { paddingHorizontal: 16, paddingTop: 6 }
});
