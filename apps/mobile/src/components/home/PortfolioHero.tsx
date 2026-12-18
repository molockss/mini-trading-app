import type { Holding, Period, StockSummary } from '@trading/core';
import { DEFAULT_PERIOD } from '@trading/core';
import { useLocale, usePortfolio, usePortfolioSeries, useTranslate } from '@trading/core/react';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMinuteClock } from '@/lib/hooks';
import { changePeriodLabel, closedNote } from '@/lib/marketLabels';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { useMarket } from '@/lib/useMarket';
import { ChangeText } from '../ChangeText';
import { PeriodSelector } from '../PeriodSelector';
import { PortfolioBalance } from './PortfolioBalance';
import { PortfolioChart } from './PortfolioChart';
import { PortfolioStats } from './PortfolioStats';
import { Text } from '../Text';

interface PortfolioHeroProps {
    holdings: readonly Holding[];
    stocks: readonly StockSummary[];
}

export function PortfolioHero({ holdings, stocks }: PortfolioHeroProps) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();
    const market = useMarket();
    const note = closedNote(market, useMinuteClock(), locale, t);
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
                    suffix={changePeriodLabel(shownPeriod, market?.status === 'closed', t)}
                />
                {note && (
                    <Text
                        style={[
                            type('caption'),
                            styles.note,
                            textStart,
                            { color: palette.textWeak }
                        ]}
                    >
                        {note}
                    </Text>
                )}
            </PortfolioBalance>
            <PortfolioChart chart={chart} />
            <View style={styles.periods}>
                <PeriodSelector value={period} onChange={setPeriod} />
            </View>
            <PortfolioStats holdings={holdings} allTime={allTime} />
        </View>
    );
}

const styles = StyleSheet.create({
    periods: { paddingHorizontal: 16, paddingTop: 6 },
    note: { marginTop: 4 }
});
