import type { Holding, PriceChange } from '@trading/core';
import { formatPrice, portfolioCost } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { numeric, type, useTextStart, useTheme } from '@/lib/theme';
import { ChangeText } from '../ChangeText';
import { Text } from '../Text';

interface PortfolioStatsProps {
    holdings: readonly Holding[];
    allTime: PriceChange;
}

export function PortfolioStats({ holdings, allTime }: PortfolioStatsProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const caption = [type('caption'), textStart, { color: palette.textWeak }];

    return (
        <View style={[styles.stats, { borderColor: palette.border }]}>
            <View style={styles.cell}>
                <Text style={caption}>{t('portfolio.allTime')}</Text>
                <ChangeText change={allTime} palette={palette} showAmount />
            </View>
            <View style={[styles.cell, styles.cost, { borderStartColor: palette.border }]}>
                <Text style={caption}>{t('portfolio.putIn')}</Text>
                <Text
                    style={[
                        type('label'),
                        styles.amount,
                        numeric,
                        textStart,
                        { color: palette.text }
                    ]}
                >
                    {formatPrice(portfolioCost(holdings))}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    stats: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginTop: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth
    },
    cell: { flex: 1, paddingVertical: 12, gap: 2 },
    cost: {
        flexGrow: 0,
        flexBasis: 132,
        paddingStart: 16,
        borderStartWidth: StyleSheet.hairlineWidth
    },
    amount: { fontWeight: '600' }
});
