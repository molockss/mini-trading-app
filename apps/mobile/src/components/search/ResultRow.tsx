import type { StockSummary } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import { useLivePrice, useTranslate } from '@trading/core/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { ChangeText } from '../ChangeText';
import { LogoTile } from '../LogoTile';
import { PriceText } from '../PriceText';

interface ResultRowProps {
    stock: StockSummary;
    onOpen: (symbol: string) => void;
}

export function ResultRow({ stock, onOpen }: ResultRowProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;
    const change = priceChange(price, stock.previousClose);

    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('list.rowLabel', {
                name: stock.name,
                symbol: stock.symbol,
                price: formatPrice(price),
                change: describeChange(change, t)
            })}
            onPress={() => onOpen(stock.symbol)}
            style={({ pressed }) => [
                styles.row,
                { borderBottomColor: palette.border, opacity: pressed ? 0.7 : 1 }
            ]}
        >
            <LogoTile symbol={stock.symbol} />
            <View style={styles.name}>
                <Text
                    style={[type('bodyStrong'), styles.symbol, textStart, { color: palette.text }]}
                >
                    {stock.symbol}
                </Text>
                <Text
                    numberOfLines={1}
                    style={[type('caption'), textStart, { color: palette.textWeak }]}
                >
                    {stock.name}
                </Text>
            </View>
            <View style={styles.price}>
                <PriceText price={price} palette={palette} style={type('bodyStrong')} />
                <ChangeText change={change} palette={palette} />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth
    },
    name: { flex: 1, minWidth: 0 },
    symbol: { writingDirection: 'ltr' },
    price: { alignItems: 'flex-end', minWidth: 84 }
});
