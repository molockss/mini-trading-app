import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Period, StockDetail } from '@trading/core';
import {
    ApiError,
    describeChange,
    formatCompactCurrency,
    formatCompactNumber,
    formatPrice,
    priceChange
} from '@trading/core';
import { historyQuery, stockQuery, useLivePrice, useMarketClient } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChangeText } from '@/components/ChangeText';
import { ConnectionChip } from '@/components/ConnectionChip';
import { LineChart } from '@/components/LineChart';
import { LogoTile } from '@/components/LogoTile';
import { PERIOD_LABELS, PeriodSelector } from '@/components/PeriodSelector';
import { PriceText } from '@/components/PriceText';
import { RangeBar } from '@/components/RangeBar';
import { StarButton } from '@/components/StarButton';
import { Message, SkeletonRows } from '@/components/States';
import { fonts, tabular, type, useTheme } from '@/lib/theme';

function Detail({ stock }: { stock: StockDetail }) {
    const palette = useTheme();
    const { api } = useMarketClient();
    const [period, setPeriod] = useState<Period>('1D');
    const history = useQuery({
        ...historyQuery(api, stock.symbol, period),
        placeholderData: keepPreviousData
    });
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;

    const shownPeriod = history.data?.period ?? '1D';
    const base = history.data?.points[0]?.p ?? stock.previousClose;
    const change = priceChange(price, base);
    const periodLabel = PERIOD_LABELS[shownPeriod].change;
    const last = history.data?.points.at(-1);
    const points =
        history.data && last ? [...history.data.points.slice(0, -1), { t: last.t, p: price }] : [];
    const card = [styles.card, { backgroundColor: palette.surface, borderColor: palette.border }];
    const stats = [
        ['Previous close', formatPrice(stock.previousClose)],
        ['Volume', formatCompactNumber(stock.stats.volume)],
        ['Market cap', formatCompactCurrency(stock.stats.marketCap)]
    ] as const;

    return (
        <ScrollView contentContainerStyle={styles.content}>
            <View style={card}>
                <View style={styles.head}>
                    <LogoTile symbol={stock.symbol} size={48} />
                    <View style={styles.name}>
                        <Text
                            accessibilityRole="header"
                            numberOfLines={1}
                            style={[styles.title, { color: palette.text }]}
                        >
                            {stock.name}
                        </Text>
                        <Text style={[type('caption'), { color: palette.textWeak }]}>
                            {stock.symbol} · {stock.exchange}
                        </Text>
                    </View>
                    <StarButton symbol={stock.symbol} name={stock.name} />
                </View>

                <PriceText price={price} palette={palette} style={styles.price} />
                <ChangeText change={change} palette={palette} showAmount suffix={periodLabel} />
                <View style={styles.status}>
                    <Text style={[type('label'), { color: palette.textWeak }]}>
                        Simulated market
                    </Text>
                    <ConnectionChip palette={palette} />
                </View>

                {history.isError && !history.data ? (
                    <Message
                        title="We couldn't load this chart."
                        actionLabel="Try again"
                        onAction={() => void history.refetch()}
                    />
                ) : (
                    <LineChart
                        points={points}
                        period={shownPeriod}
                        direction={change.direction}
                        label={`${stock.name} price, ${periodLabel}, now ${formatPrice(price)}, ${describeChange(change)}`}
                    />
                )}
                <PeriodSelector value={period} onChange={setPeriod} />
            </View>

            <View style={card}>
                <RangeBar
                    label="Day range"
                    low={stock.stats.dayLow}
                    high={stock.stats.dayHigh}
                    current={price}
                />
                <RangeBar
                    label="52-week range"
                    low={stock.stats.yearLow}
                    high={stock.stats.yearHigh}
                    current={price}
                />
                {stats.map(([label, value]) => (
                    <View key={label} style={[styles.stat, { borderTopColor: palette.border }]}>
                        <Text style={[type('label'), { color: palette.textWeak }]}>{label}</Text>
                        <Text style={[type('body'), tabular, { color: palette.text }]}>
                            {value}
                        </Text>
                    </View>
                ))}
            </View>

            <View style={card}>
                <Text style={[type('label'), { color: palette.text }]}>About</Text>
                <Text style={[type('body'), { color: palette.textWeak }]}>{stock.about}</Text>
            </View>
        </ScrollView>
    );
}

export default function StockScreen() {
    const { symbol } = useLocalSearchParams<{ symbol: string }>();
    const { api } = useMarketClient();
    const stock = useQuery({
        ...stockQuery(api, symbol),
        retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2
    });
    const missing = stock.error instanceof ApiError && stock.error.status === 404;

    return (
        <>
            <Stack.Screen options={{ title: symbol }} />
            {stock.isPending && <SkeletonRows rows={4} />}
            {stock.isError && (
                <Message
                    title={missing ? `We don't list ${symbol}` : "We couldn't load this stock."}
                    {...(missing
                        ? {}
                        : { actionLabel: 'Try again', onAction: () => void stock.refetch() })}
                />
            )}
            {stock.data && <Detail stock={stock.data} />}
        </>
    );
}

const styles = StyleSheet.create({
    content: { padding: 16, gap: 16 },
    card: { padding: 16, borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    name: { flex: 1, minWidth: 0 },
    title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
    price: { fontSize: 36, lineHeight: 44, fontWeight: '600', marginTop: 12 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 8 },
    stat: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth
    }
});
