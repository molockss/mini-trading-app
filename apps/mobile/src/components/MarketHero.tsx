import type { StockSummary } from '@trading/core';
import { priceChange } from '@trading/core';
import { useLivePrice, useMarketBreadth } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fonts, tabular, type, useBrandTheme } from '@/lib/theme';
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
                    <Text style={[styles.symbol, { color: palette.text }]}>{stock.symbol}</Text>
                    <Text numberOfLines={1} style={[type('caption'), { color: palette.textWeak }]}>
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

export function MarketHero({ stocks }: { stocks: StockSummary[] }) {
    const palette = useBrandTheme();
    const { rising, falling, unchanged } = useMarketBreadth(stocks);
    const mood =
        rising > falling
            ? 'Most of the market is rising'
            : rising < falling
              ? 'Most of the market is falling'
              : 'The market is evenly split';

    return (
        <View style={[styles.hero, { backgroundColor: palette.background }]}>
            <View style={styles.top}>
                <Text style={[type('label'), { color: palette.primary }]}>Today</Text>
                <ConnectionChip palette={palette} />
            </View>
            <Text accessibilityRole="header" style={[styles.mood, { color: palette.text }]}>
                {mood}
            </Text>

            <View
                accessible
                accessibilityLabel={`${rising} of ${stocks.length} stocks rising, ${falling} falling`}
            >
                <View style={styles.bar}>
                    <View
                        style={[
                            styles.segment,
                            { flex: rising, backgroundColor: palette.positive }
                        ]}
                    />
                    <View
                        style={[
                            styles.segment,
                            { flex: unchanged, backgroundColor: palette.stale }
                        ]}
                    />
                    <View
                        style={[
                            styles.segment,
                            { flex: falling, backgroundColor: palette.negative }
                        ]}
                    />
                </View>
                <View style={styles.counts}>
                    <Text style={[type('label'), tabular, { color: palette.positive }]}>
                        {rising} rising
                    </Text>
                    <Text style={[type('label'), tabular, { color: palette.negative }]}>
                        {falling} falling
                    </Text>
                </View>
            </View>

            <Text style={[type('label'), styles.moversTitle, { color: palette.textWeak }]}>
                Biggest movers · simulated market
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
    mood: {
        fontFamily: fonts.display,
        fontSize: 28,
        lineHeight: 36,
        marginTop: 4,
        marginBottom: 16
    },
    bar: { flexDirection: 'row', height: 8, gap: 4 },
    segment: { borderRadius: radii.full },
    counts: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    moversTitle: { marginTop: 20 },
    movers: { marginHorizontal: -20, marginTop: 12 },
    moversContent: { paddingHorizontal: 20, gap: 12 },
    card: { width: 168, padding: 16, borderRadius: radii.lg, gap: 12 },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    cardName: { flex: 1, minWidth: 0 },
    symbol: { fontFamily: fonts.display, fontSize: 14, lineHeight: 20 },
    cardFoot: { alignItems: 'flex-start', gap: 2 }
});
