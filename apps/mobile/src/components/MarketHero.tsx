import { useQuery } from '@tanstack/react-query';
import type { Holding, StockSummary } from '@trading/core';
import { formatPrice, priceChange } from '@trading/core';
import {
    portfolioQuery,
    useLivePrice,
    useMarketClient,
    usePortfolio,
    useTranslate
} from '@trading/core/react';
import { radii } from '@trading/tokens';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fonts, numeric, tabular, type, useBrandTheme, useTextStart } from '@/lib/theme';
import { ChangeText } from './ChangeText';
import { ConnectionChip } from './ConnectionChip';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';

const MOVER_COUNT = 4;

function topMovers(stocks: readonly StockSummary[]): StockSummary[] {
    const magnitude = (stock: StockSummary) =>
        Math.abs(priceChange(stock.price, stock.previousClose).basisPoints);
    return [...stocks].sort((a, b) => magnitude(b) - magnitude(a)).slice(0, MOVER_COUNT);
}

function MoverCard({ stock }: { stock: StockSummary }) {
    const palette = useBrandTheme();
    const textStart = useTextStart();
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;

    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${stock.name}, ${stock.symbol}`}
            onPress={() =>
                router.push({ pathname: '/stocks/[symbol]', params: { symbol: stock.symbol } })
            }
            style={({ pressed }) => [
                styles.card,
                { backgroundColor: palette.surface, opacity: pressed ? 0.8 : 1 }
            ]}
        >
            <View style={styles.cardHead}>
                <LogoTile symbol={stock.symbol} size={36} dark />
                <View style={styles.cardName}>
                    <Text style={[styles.symbol, textStart, { color: palette.text }]}>
                        {stock.symbol}
                    </Text>
                    <Text
                        numberOfLines={1}
                        style={[type('caption'), textStart, { color: palette.textWeak }]}
                    >
                        {stock.name}
                    </Text>
                </View>
            </View>
            <Sparkline points={stock.sparkline} palette={palette} width={136} height={40} area />
            <View style={styles.cardFoot}>
                <PriceText price={price} palette={palette} style={type('bodyStrong')} />
                <ChangeText change={priceChange(price, stock.previousClose)} palette={palette} />
            </View>
        </Pressable>
    );
}

const NO_HOLDINGS: Holding[] = [];

export function MarketHero({ stocks }: { stocks: StockSummary[] }) {
    const palette = useBrandTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const { api } = useMarketClient();
    const portfolio = useQuery(portfolioQuery(api));
    const holdings = portfolio.data?.holdings ?? NO_HOLDINGS;
    const { value, today, allTime } = usePortfolio(holdings, stocks);

    return (
        <View style={[styles.hero, { backgroundColor: palette.background }]}>
            <View style={styles.top}>
                <Text
                    accessibilityRole="header"
                    style={[type('label'), { color: palette.textWeak }]}
                >
                    {t('portfolio.value')}
                </Text>
                <ConnectionChip palette={palette} />
            </View>
            {portfolio.data ? (
                <>
                    <Text style={[styles.value, numeric, textStart, { color: palette.text }]}>
                        {formatPrice(value)}
                    </Text>
                    <ChangeText
                        change={today}
                        palette={palette}
                        showAmount
                        suffix={t('portfolio.today')}
                    />
                    <View style={[styles.stats, { borderTopColor: palette.border }]}>
                        <View style={styles.stat}>
                            <Text style={[type('caption'), textStart, { color: palette.textWeak }]}>
                                {t('portfolio.allTime')}
                            </Text>
                            <ChangeText change={allTime} palette={palette} showAmount />
                        </View>
                        <View style={styles.stat}>
                            <Text style={[type('caption'), textStart, { color: palette.textWeak }]}>
                                {t('portfolio.holdings')}
                            </Text>
                            <Text
                                style={[type('label'), tabular, textStart, { color: palette.text }]}
                            >
                                {t('portfolio.count', { count: holdings.length })}
                            </Text>
                        </View>
                    </View>
                </>
            ) : (
                <View style={styles.valuePlaceholder} />
            )}

            <Text
                style={[type('label'), styles.moversTitle, textStart, { color: palette.textWeak }]}
            >
                {t('portfolio.movers')} · {t('status.simulated')}
            </Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.movers}
                contentContainerStyle={styles.moversContent}
            >
                {topMovers(stocks).map((stock) => (
                    <MoverCard key={stock.symbol} stock={stock} />
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: { margin: 16, padding: 20, borderRadius: radii.xl },
    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    value: {
        fontFamily: fonts.display,
        fontSize: 36,
        lineHeight: 44,
        marginTop: 4,
        marginBottom: 2
    },
    valuePlaceholder: { height: 126 },
    stats: {
        flexDirection: 'row',
        gap: 32,
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth
    },
    stat: { gap: 4 },
    moversTitle: { marginTop: 20 },
    movers: { marginHorizontal: -20, marginTop: 12 },
    moversContent: { paddingHorizontal: 20, gap: 12 },
    card: { width: 168, padding: 16, borderRadius: radii.lg, gap: 12 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    cardName: { flex: 1, minWidth: 0 },
    symbol: { fontFamily: fonts.display, fontSize: 14, lineHeight: 20 },
    cardFoot: { alignItems: 'flex-start', gap: 2 }
});
