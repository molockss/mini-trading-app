import type { StockSummary } from '@trading/core';
import { describeChange, formatPrice, priceChange } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { stockRowHeight } from '@/lib/listLabels';
import { useRowPrice } from '@/lib/liveRows';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { ChangeText } from './ChangeText';
import { LogoTile } from './LogoTile';
import { PriceText } from './PriceText';
import { Sparkline } from './Sparkline';
import { StarButton } from './StarButton';
import { Text } from './Text';

export const StockRow = memo(function StockRow({ stock }: { stock: StockSummary }) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const { fontScale } = useWindowDimensions();
    const price = useRowPrice(stock);
    const change = priceChange(price, stock.previousClose);

    return (
        <View
            style={[
                styles.row,
                { height: stockRowHeight(fontScale), borderBottomColor: palette.border }
            ]}
        >
            <Pressable
                accessibilityRole="link"
                accessibilityLabel={t('list.rowLabel', {
                    name: stock.name,
                    symbol: stock.symbol,
                    price: formatPrice(price),
                    change: describeChange(change, t)
                })}
                onPress={() =>
                    router.push({ pathname: '/stocks/[symbol]', params: { symbol: stock.symbol } })
                }
                style={({ pressed }) => [styles.main, { opacity: pressed ? 0.7 : 1 }]}
            >
                <LogoTile symbol={stock.symbol} />
                <View style={styles.name}>
                    <Text
                        numberOfLines={1}
                        style={[type('body'), textStart, { color: palette.text }]}
                    >
                        {stock.name}
                    </Text>
                    <Text style={[type('caption'), textStart, { color: palette.textWeak }]}>
                        {stock.symbol}
                    </Text>
                </View>
                <Sparkline
                    points={stock.sparkline}
                    direction={change.direction}
                    palette={palette}
                    width={56}
                    height={24}
                />
                <View style={styles.price}>
                    <PriceText price={price} palette={palette} style={type('bodyStrong')} />
                    <ChangeText change={change} palette={palette} />
                </View>
            </Pressable>
            <StarButton symbol={stock.symbol} name={stock.name} />
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingStart: 16,
        paddingEnd: 4,
        borderBottomWidth: StyleSheet.hairlineWidth
    },
    main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' },
    name: { flex: 1, minWidth: 0 },
    price: { alignItems: 'flex-end', minWidth: 84 }
});
