import type { Holding, StockSummary } from '@trading/core';
import { MICRO_SHARES, formatPrice, formatQuantity, positionOf } from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isolate } from '@/lib/bidi';
import { numeric, tabular, type, usePriceColor, useTextStart, useTheme } from '@/lib/theme';
import { ChangeText } from './ChangeText';
import { LogoTile } from './LogoTile';

export function HoldingRow({ holding, stock }: { holding: Holding; stock: StockSummary }) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const priceColor = usePriceColor(palette);
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const position = positionOf(holding, price, stock.previousClose);
    const shares = t(holding.quantity === MICRO_SHARES ? 'holdings.share' : 'holdings.shares', {
        count: formatQuantity(holding.quantity)
    });

    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('holdings.rowLabel', {
                name: stock.name,
                shares,
                value: formatPrice(position.value)
            })}
            onPress={() =>
                router.push({ pathname: '/stocks/[symbol]', params: { symbol: stock.symbol } })
            }
            style={({ pressed }) => [
                styles.row,
                { borderBottomColor: palette.border, opacity: pressed ? 0.7 : 1 }
            ]}
        >
            <LogoTile symbol={stock.symbol} />
            <View style={styles.name}>
                <Text numberOfLines={1} style={[type('body'), textStart, { color: palette.text }]}>
                    {stock.name}
                </Text>
                <Text style={[type('caption'), tabular, textStart, { color: palette.textWeak }]}>
                    {shares} · {isolate(formatPrice(price))}
                </Text>
            </View>
            <View style={styles.value}>
                <Text style={[type('bodyStrong'), numeric, { color: priceColor }]}>
                    {formatPrice(position.value)}
                </Text>
                <ChangeText change={position.today} palette={palette} showAmount />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth
    },
    name: { flex: 1, minWidth: 0 },
    value: { alignItems: 'flex-end' }
});
