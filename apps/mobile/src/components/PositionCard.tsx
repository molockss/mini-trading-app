import type { Holding } from '@trading/core';
import { MICRO_SHARES, formatAed, formatPrice, formatQuantity, positionOf } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { StyleSheet, View } from 'react-native';
import { isolate } from '@/lib/bidi';
import { numeric, tabular, type, usePriceColor, useTextStart, useTheme } from '@/lib/theme';
import { ChangeText } from './ChangeText';
import { Text } from './Text';

interface PositionCardProps {
    holding: Holding;
    price: number;
    previousClose: number;
}

export function PositionCard({ holding, price, previousClose }: PositionCardProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const priceColor = usePriceColor(palette);
    const position = positionOf(holding, price, previousClose);
    const oneShare = position.quantity === MICRO_SHARES;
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
            <Text style={[styles.value, numeric, textStart, { color: priceColor }]}>
                {formatPrice(position.value)}
            </Text>
            <Text style={[type('caption'), numeric, textStart, { color: palette.textWeak }]}>
                {t('currency.approx', { amount: formatAed(position.value) })}
            </Text>
            <Text
                style={[
                    type('caption'),
                    tabular,
                    styles.summary,
                    textStart,
                    { color: palette.textWeak }
                ]}
            >
                {t(oneShare ? 'position.summaryOne' : 'position.summary', {
                    count: formatQuantity(position.quantity),
                    price: isolate(formatPrice(position.averageCost))
                })}
            </Text>
            {rows.map(([label, change]) => (
                <View key={label} style={[styles.stat, { borderTopColor: palette.border }]}>
                    <Text style={[type('label'), { color: palette.textWeak }]}>{label}</Text>
                    <ChangeText change={change} palette={palette} showAmount />
                </View>
            ))}
            <View style={[styles.rate, { borderTopColor: palette.border }]}>
                <Text style={[type('caption'), textStart, { color: palette.textWeak }]}>
                    {t('currency.rate')}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { padding: 16, borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
    value: { fontSize: 24, lineHeight: 32, fontWeight: '600', marginTop: 4 },
    summary: { marginTop: 4, marginBottom: 8 },
    stat: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth
    },
    rate: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth }
});
