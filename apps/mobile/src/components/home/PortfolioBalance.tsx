import { formatAed, formatPrice } from '@trading/core';
import { useConnectionStatus, useTranslate } from '@trading/core/react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { numeric, type, usePriceColor, useTextStart, useTheme } from '@/lib/theme';
import { ConnectionChip } from '../ConnectionChip';
import { MarketChip } from '../MarketChip';

export function PortfolioBalance({ value, children }: { value: number; children: ReactNode }) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const priceColor = usePriceColor(palette);
    const status = useConnectionStatus();

    return (
        <View style={styles.block}>
            <View style={styles.spread}>
                <Text
                    accessibilityRole="header"
                    style={[type('label'), { color: palette.textWeak }]}
                >
                    {t('portfolio.value')}
                </Text>
                <View style={styles.chips}>
                    {status !== 'live' && <ConnectionChip palette={palette} />}
                    <MarketChip palette={palette} />
                </View>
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
    chips: {
        flexShrink: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        alignItems: 'center',
        columnGap: 12,
        rowGap: 4
    },
    value: { fontSize: 40, lineHeight: 48, fontWeight: '600', letterSpacing: -1, marginTop: 6 },
    converted: { fontWeight: '400', marginBottom: 8 }
});
