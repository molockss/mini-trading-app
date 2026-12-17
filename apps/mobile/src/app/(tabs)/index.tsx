import { useQuery } from '@tanstack/react-query';
import { stocksBySymbolQuery, useMarketClient, useTranslate } from '@trading/core/react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HoldingRow } from '@/components/HoldingRow';
import { FirstStepCard } from '@/components/home/FirstStepCard';
import { NewInvestorHome } from '@/components/home/NewInvestorHome';
import { PortfolioHero } from '@/components/home/PortfolioHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Note } from '@/components/States';
import { StockList } from '@/components/StockList';
import { useRefresh } from '@/lib/hooks';
import { requestableSymbols, stocksInOrder } from '@/lib/symbols';
import { fonts, tabular, type, useTheme } from '@/lib/theme';
import { useHoldings } from '@/lib/useHoldings';

export default function HomeScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const { api } = useMarketClient();
    const portfolio = useHoldings();
    const { holdings } = portfolio;
    const held = new Map(holdings.map((holding) => [holding.symbol, holding]));
    const symbols = requestableSymbols(holdings.map((holding) => holding.symbol));
    const priced = useQuery({ ...stocksBySymbolQuery(api, symbols), enabled: symbols.length > 0 });
    const { refreshing, onRefresh } = useRefresh(() =>
        Promise.all([portfolio.refetch(), priced.refetch()])
    );

    function rows() {
        if (!portfolio.ready) return undefined;
        if (symbols.length === 0) return [];
        return priced.data && stocksInOrder(symbols, priced.data);
    }
    const stocks = rows();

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
                failed={portfolio.failed || priced.isError}
                onRetry={() => void (portfolio.failed ? portfolio.refetch() : priced.refetch())}
                refreshing={refreshing}
                onRefresh={onRefresh}
                renderRow={(stock) => (
                    <HoldingRow holding={held.get(stock.symbol)!} stock={stock} />
                )}
                header={
                    stocks && stocks.length > 0 ? (
                        <>
                            <PortfolioHero holdings={holdings} stocks={stocks} />
                            <View style={styles.heading}>
                                <Text
                                    accessibilityRole="header"
                                    style={[styles.title, { color: palette.text }]}
                                >
                                    {t('holdings.heading')}
                                </Text>
                                <Text
                                    style={[type('caption'), tabular, { color: palette.textWeak }]}
                                >
                                    {t('holdings.companies', { count: holdings.length })}
                                </Text>
                            </View>
                        </>
                    ) : undefined
                }
                empty={<FirstStepCard />}
                footer={<Note>{t('disclaimer.text')}</Note>}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    heading: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 4
    },
    title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 }
});
