import { formatAed, formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { numeric, type, usePriceColor, useTextStart, useTheme } from '@/lib/theme';
import { StatusChips } from '../StatusChips';
import { Text } from '../Text';

export function PortfolioBalance({ value, children }: { value: number; children: ReactNode }) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const priceColor = usePriceColor(palette);

    return (
        <View style={styles.block}>
            <View style={styles.spread}>
                <Text
                    accessibilityRole="header"
                    style={[type('label'), { color: palette.textWeak }]}
                >
                    {t('portfolio.value')}
                </Text>
                <StatusChips align="end" />
            </View>
            <Text style={[styles.value, numeric, textStart, { color: priceColor }]}>
                {formatPrice(value)}
            </Text>
            <Text
                style={[
                    type('label'),
                    styles.converted,
                    numeric,
                    textStart,
                    { color: palette.textWeak }
                ]}
            >
                {t('currency.approx', { amount: formatAed(value) })}
            </Text>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    block: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
    spread: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12
    },
    value: { fontSize: 40, lineHeight: 48, fontWeight: '600', letterSpacing: -1, marginTop: 6 },
    converted: { fontWeight: '400', marginBottom: 8 }
});
