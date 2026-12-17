import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Holding, Period, StockDetail } from '@trading/core';
import {
    ApiError,
    describeChange,
    formatCompactCurrency,
    formatCompactNumber,
    formatPrice,
    positionOf,
    priceChange
} from '@trading/core';
import {
    historyQuery,
    portfolioQuery,
    stockQuery,
    useLivePrice,
    useMarketClient,
    useLocale,
    useTranslate
} from '@trading/core/react';
import { radii } from '@trading/tokens';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChangeText } from '@/components/ChangeText';
import { ConnectionChip } from '@/components/ConnectionChip';
import { LineChart } from '@/components/LineChart';
import { LogoTile } from '@/components/LogoTile';
import { PeriodSelector } from '@/components/PeriodSelector';
import { PriceText } from '@/components/PriceText';
import { RangeBar } from '@/components/RangeBar';
import { StackHeader } from '@/components/StackHeader';
import { StarButton } from '@/components/StarButton';
import { Message, SkeletonRows } from '@/components/States';
import { isolate } from '@/lib/bidi';
import { fonts, numeric, tabular, type, useTextStart, useTheme } from '@/lib/theme';

function PositionCard({
    holding,
    price,
    previousClose
}: {
    holding: Holding;
    price: number;
    previousClose: number;
}) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const position = positionOf(holding, price, previousClose);
    const rows = [
        [t('position.today'), position.today],
        [t('position.total'), position.total]
    ] as const;

    return (
        <View
            style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
            <Text style={[type('label'), textStart, { color: palette.text }]}>
                {t('position.title')}
            </Text>
            <Text style={[styles.positionValue, numeric, textStart, { color: palette.text }]}>
                {formatPrice(position.value)}
            </Text>
            <Text
                style={[
                    type('caption'),
                    tabular,
                    styles.positionNote,
                    textStart,
                    { color: palette.textWeak }
                ]}
            >
                {t('position.summary', {
                    count: position.shares,
                    price: isolate(formatPrice(position.averageCost))
                })}
            </Text>
            {rows.map(([label, change]) => (
                <View key={label} style={[styles.stat, { borderTopColor: palette.border }]}>
                    <Text style={[type('label'), { color: palette.textWeak }]}>{label}</Text>
                    <ChangeText change={change} palette={palette} showAmount />
                </View>
            ))}
        </View>
    );
}

function Detail({ stock }: { stock: StockDetail }) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();
    const insets = useSafeAreaInsets();
    const { api } = useMarketClient();
    const [period, setPeriod] = useState<Period>('1D');
    const history = useQuery({
        ...historyQuery(api, stock.symbol, period),
        placeholderData: keepPreviousData
    });
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const portfolio = useQuery(portfolioQuery(api));
    const holding = portfolio.data?.holdings.find((held) => held.symbol === stock.symbol);

    const shownPeriod = history.data?.period ?? '1D';
    const base = history.data?.points[0]?.p ?? stock.previousClose;
    const change = priceChange(price, base);
    const periodLabel = t(`period.${shownPeriod}.change`);
    const last = history.data?.points.at(-1);
    const points =
        history.data && last ? [...history.data.points.slice(0, -1), { t: last.t, p: price }] : [];
    const card = [styles.card, { backgroundColor: palette.surface, borderColor: palette.border }];
    const stats = [
        [t('detail.previousClose'), formatPrice(stock.previousClose)],
        [t('detail.volume'), formatCompactNumber(stock.stats.volume)],
        [t('detail.marketCap'), formatCompactCurrency(stock.stats.marketCap)]
    ] as const;

    return (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
            <View style={card}>
                <View style={styles.head}>
                    <LogoTile symbol={stock.symbol} size={48} />
                    <View style={styles.name}>
                        <Text
                            accessibilityRole="header"
                            numberOfLines={1}
                            style={[styles.title, textStart, { color: palette.text }]}
                        >
                            {stock.name}
                        </Text>
                        <Text style={[type('caption'), textStart, { color: palette.textWeak }]}>
                            {stock.symbol} · {stock.exchange}
                        </Text>
                    </View>
                    <StarButton symbol={stock.symbol} name={stock.name} />
                </View>

                <PriceText price={price} palette={palette} style={styles.price} />
                <ChangeText change={change} palette={palette} showAmount suffix={periodLabel} />
                <View style={styles.status}>
                    <Text style={[type('label'), { color: palette.textWeak }]}>
                        {t('status.simulated')}
                    </Text>
                    <ConnectionChip palette={palette} />
                </View>

                {history.isError && !history.data ? (
                    <Message
                        title={t('detail.chartFailed')}
                        actionLabel={t('error.retry')}
                        onAction={() => void history.refetch()}
                    />
                ) : (
                    <LineChart
                        points={points}
                        period={shownPeriod}
                        direction={change.direction}
                        label={t('detail.chartLabel', {
                            name: stock.name,
                            period: periodLabel,
                            price: formatPrice(price),
                            change: describeChange(change, t)
                        })}
                    />
                )}
                <PeriodSelector value={period} onChange={setPeriod} />
            </View>
            {holding && (
                <PositionCard holding={holding} price={price} previousClose={stock.previousClose} />
            )}

            <View style={card}>
                <RangeBar
                    label={t('detail.dayRange')}
                    low={stock.stats.dayLow}
                    high={stock.stats.dayHigh}
                    current={price}
                />
                <RangeBar
                    label={t('detail.yearRange')}
                    low={stock.stats.yearLow}
                    high={stock.stats.yearHigh}
                    current={price}
                />
                {stats.map(([label, value]) => (
                    <View key={label} style={[styles.stat, { borderTopColor: palette.border }]}>
                        <Text style={[type('label'), { color: palette.textWeak }]}>{label}</Text>
                        <Text style={[type('body'), numeric, { color: palette.text }]}>
                            {value}
                        </Text>
                    </View>
                ))}
            </View>

            <View style={card}>
                <Text style={[type('label'), textStart, { color: palette.text }]}>
                    {t('detail.about')}
                </Text>
                <Text style={[type('body'), textStart, { color: palette.textWeak }]}>
                    {stock.about[locale]}
                </Text>
            </View>
        </ScrollView>
    );
}

export default function StockScreen() {
    const { symbol } = useLocalSearchParams<{ symbol: string }>();
    const t = useTranslate();
    const { api } = useMarketClient();
    const stock = useQuery({
        ...stockQuery(api, symbol),
        retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2
    });
    const missing = stock.error instanceof ApiError && stock.error.status === 404;

    return (
        <View style={styles.screen}>
            <StackHeader title={symbol} />
            {stock.isPending && <SkeletonRows rows={4} />}
            {stock.isError && (
                <Message
                    title={missing ? t('detail.notListed', { symbol }) : t('detail.stockFailed')}
                    {...(missing
                        ? {}
                        : { actionLabel: t('error.retry'), onAction: () => void stock.refetch() })}
                />
            )}
            {stock.data && <Detail stock={stock.data} />}
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { padding: 16, gap: 16 },
    card: { padding: 16, borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    name: { flex: 1, minWidth: 0 },
    title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
    positionValue: { fontSize: 24, lineHeight: 32, fontWeight: '600', marginTop: 4 },
    positionNote: { marginBottom: 8 },
    price: { fontSize: 36, lineHeight: 44, fontWeight: '600', marginTop: 12 },
    status: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 8 },
    stat: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth
    }
});
