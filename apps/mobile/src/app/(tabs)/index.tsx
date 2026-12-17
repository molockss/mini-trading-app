import { useQuery } from '@tanstack/react-query';
import { portfolioQuery, useMarketClient } from '@trading/core/react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HoldingRow } from '@/components/HoldingRow';
import { MarketHero } from '@/components/MarketHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, useTheme } from '@/lib/theme';

export default function HomeScreen() {
    const palette = useTheme();
    const { api } = useMarketClient();
    const portfolio = useQuery(portfolioQuery(api));
    const held = new Map(portfolio.data?.holdings.map((holding) => [holding.symbol, holding]));

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <StockList
                waiting={portfolio.isPending}
                select={(stocks) => stocks.filter((stock) => held.has(stock.symbol))}
                renderRow={(stock) => (
                    <HoldingRow holding={held.get(stock.symbol)!} stock={stock} />
                )}
                header={(stocks) => (
                    <>
                        <MarketHero stocks={stocks} />
                        <Text
                            accessibilityRole="header"
                            style={[styles.title, { color: palette.text }]}
                        >
                            Your holdings
                        </Text>
                    </>
                )}
                empty={<Message title="No holdings yet" />}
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
        paddingBottom: 4
    }
});
