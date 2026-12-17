import type { StockSummary } from '@trading/core';
import { priceChange } from '@trading/core';
import { useLivePrice } from '@trading/core/react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type, useTheme } from '@/lib/theme';
import { ChangeText } from './ChangeText';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';
import { StarButton } from './StarButton';

export function StockRow({ stock }: { stock: StockSummary }) {
    const palette = useTheme();
    const quote = useLivePrice(stock.symbol, { price: stock.price, ts: stock.updatedAt });
    const price = quote?.price ?? stock.price;

    return (
        <View style={[styles.row, { borderBottomColor: palette.border }]}>
            <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${stock.name}, ${stock.symbol}`}
                onPress={() =>
                    router.push({ pathname: '/stocks/[symbol]', params: { symbol: stock.symbol } })
                }
                style={({ pressed }) => [styles.main, { opacity: pressed ? 0.7 : 1 }]}
            >
                <LogoTile symbol={stock.symbol} />
                <View style={styles.name}>
                    <Text numberOfLines={1} style={[type('body'), { color: palette.text }]}>
                        {stock.name}
                    </Text>
                    <Text style={[type('caption'), { color: palette.textWeak }]}>
                        {stock.symbol}
                    </Text>
                </View>
                <Sparkline points={stock.sparkline} palette={palette} width={56} height={24} />
                <View style={styles.price}>
                    <PriceText price={price} palette={palette} style={type('bodyStrong')} />
                    <ChangeText
                        change={priceChange(price, stock.previousClose)}
                        palette={palette}
                    />
                </View>
            </Pressable>
            <StarButton symbol={stock.symbol} name={stock.name} />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 4,
        borderBottomWidth: StyleSheet.hairlineWidth
    },
    main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
    name: { flex: 1, minWidth: 0 },
    price: { alignItems: 'flex-end', minWidth: 84 }
});
