import { useQuery } from '@tanstack/react-query';
import type { Period, StockDetail } from '@trading/core';
import {
    ApiError,
    DEFAULT_PERIOD,
    describeChange,
    formatCompactCurrency,
    formatCompactNumber,
    formatPrice,
    symbolSchema
} from '@trading/core';
import {
    marketStatusQuery,
    stockQuery,
    useConnectionStatus,
    useLocale,
    useMarketClient,
    useStaleSince,
    useStockDetailView,
    useTranslate
} from '@trading/core/react';
import { radii } from '@trading/tokens';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChangeText } from '@/components/ChangeText';
import { ExplainLabel } from '@/components/ExplainLabel';
import { LineChart } from '@/components/LineChart';
import { PeriodSelector } from '@/components/PeriodSelector';
import { PositionCard } from '@/components/PositionCard';
import { PriceText } from '@/components/PriceText';
import { RangeBar } from '@/components/RangeBar';
import { StackHeader } from '@/components/StackHeader';
import { StaleStrip } from '@/components/StaleStrip';
import { StarButton } from '@/components/StarButton';
import { StatusChips } from '@/components/StatusChips';
import { Message, SkeletonRows } from '@/components/States';
import { fonts, numeric, type, useTextStart, useTheme } from '@/lib/theme';
import { staleNote, useIsStale } from '@/lib/stale';
import { useHoldings } from '@/lib/useHoldings';
import { Text } from '@/components/Text';

function Detail({ stock }: { stock: StockDetail }) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();
    const insets = useSafeAreaInsets();
    const { api } = useMarketClient();
    const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
    const { price, change, points, shownPeriod, history } = useStockDetailView(stock, period);
    const { holdings } = useHoldings();
    const market = useQuery(marketStatusQuery(api));
    const staleSince = useStaleSince();
    const stale = useIsStale();
    const status = useConnectionStatus();
    const holding = holdings.find((held) => held.symbol === stock.symbol);

    const periodLabel = t(`period.${shownPeriod}.change`);
    const closed = market.data?.status === 'closed';
    const changeLabel =
        closed && shownPeriod === DEFAULT_PERIOD ? t('market.atClose') : periodLabel;
    const card = [styles.card, { backgroundColor: palette.surface, borderColor: palette.border }];
    const stats = [
        ['previousClose', formatPrice(stock.previousClose)],
        ['volume', formatCompactNumber(stock.stats.volume)],
        ['marketCap', formatCompactCurrency(stock.stats.marketCap)]
    ] as const;

    return (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
            <View style={card}>
                <View style={styles.head}>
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
                <ChangeText change={change} palette={palette} showAmount suffix={changeLabel} />
                {stale && (
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[type('label'), styles.stale, textStart, { color: palette.warning }]}
                    >
                        {staleNote(staleSince, status, locale, t)}
                    </Text>
                )}
                <View style={styles.status}>
                    <StatusChips />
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
                    term="dayRange"
                    low={stock.stats.dayLow}
                    high={stock.stats.dayHigh}
                    current={price}
                />
                <RangeBar
                    term="yearRange"
                    low={stock.stats.yearLow}
                    high={stock.stats.yearHigh}
                    current={price}
                />
                {stats.map(([term, value]) => (
                    <View key={term} style={[styles.stat, { borderTopColor: palette.border }]}>
                        <ExplainLabel term={term} />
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
    const listable = symbolSchema.safeParse(symbol).success;
    const stock = useQuery({
        ...stockQuery(api, symbol),
        enabled: listable,
        retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2
    });
    const missing = !listable || (stock.error instanceof ApiError && stock.error.status === 404);

    return (
        <View style={styles.screen}>
            <StackHeader />
            <StaleStrip />
            {listable && stock.isPending && <SkeletonRows rows={4} />}
            {(stock.isError || !listable) && (
                <Message
                    prominent
                    title={missing ? t('detail.notListed', { symbol }) : t('detail.stockFailed')}
                    actionLabel={t(missing ? 'holdings.browse' : 'error.retry')}
                    onAction={() => (missing ? router.navigate('/markets') : void stock.refetch())}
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
    price: { fontSize: 36, lineHeight: 44, fontWeight: '600', marginTop: 12 },
    status: { marginVertical: 8 },
    stale: { marginTop: 4 },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth
    }
});
