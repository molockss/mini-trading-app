import type { StockSummary } from '@trading/core';
import { useStocksBySymbol, useTranslate } from '@trading/core/react';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HoldingRow } from '@/components/HoldingRow';
import { NewInvestorHome } from '@/components/home/NewInvestorHome';
import { PortfolioHero } from '@/components/home/PortfolioHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Note } from '@/components/States';
import { StockList } from '@/components/StockList';
import { useRefresh } from '@/lib/hooks';
import { fonts, tabular, type, useTextStart, useTheme } from '@/lib/theme';
import { useHoldings } from '@/lib/useHoldings';
import { useMarket } from '@/lib/useMarket';
import { Text } from '@/components/Text';

export default function HomeScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const closed = useMarket()?.status === 'closed';
    const portfolio = useHoldings();
    const { holdings } = portfolio;
    const held = useMemo(
        () => new Map(holdings.map((holding) => [holding.symbol, holding])),
        [holdings]
    );
    const symbols = useMemo(() => [...held.keys()], [held]);
    const priced = useStocksBySymbol(symbols, portfolio.ready);
    const stocks = priced.waiting || priced.failed ? undefined : priced.stocks;
    const { refreshing, onRefresh } = useRefresh(() =>
        Promise.all([portfolio.refetch(), priced.refetch()])
    );
    const renderRow = useCallback(
        (stock: StockSummary) => <HoldingRow holding={held.get(stock.symbol)!} stock={stock} />,
        [held]
    );

    if (stocks?.length === 0) {
        return (
            <SafeAreaView edges={['top']} style={styles.screen}>
                <ScreenHeader />
                <NewInvestorHome />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <StockList
                stocks={stocks}
                failed={portfolio.failed || priced.failed}
                onRetry={() => void (portfolio.failed ? portfolio.refetch() : priced.refetch())}
                refreshing={refreshing}
                onRefresh={onRefresh}
                renderRow={renderRow}
                header={
                    stocks ? (
                        <>
                            <PortfolioHero holdings={holdings} stocks={stocks} />
                            <Text
                                accessibilityRole="header"
                                style={[styles.title, textStart, { color: palette.text }]}
                            >
                                {t('holdings.heading')}
                            </Text>
                            <View style={styles.columns}>
                                <Text
                                    style={[type('caption'), tabular, { color: palette.textWeak }]}
                                >
                                    {t('holdings.companies', { count: holdings.length })}
                                </Text>
                                <Text style={[type('caption'), { color: palette.textWeak }]}>
                                    {t(
                                        closed
                                            ? 'holdings.lastSessionColumn'
                                            : 'holdings.todayColumn'
                                    )}
                                </Text>
                            </View>
                        </>
                    ) : undefined
                }
                footer={<Note>{t('disclaimer.text')}</Note>}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    title: {
        fontFamily: fonts.display,
        fontSize: 20,
        lineHeight: 28,
        paddingHorizontal: 16,
        paddingTop: 20
    },
    columns: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 4
    }
});
