import type { StockSummary } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { useMarket } from '@/lib/useMarket';
import { Section } from './Section';
import { StockRow } from './StockRow';
import { Text } from './Text';

interface StarterSectionProps {
    stocks: readonly StockSummary[];
    hinted?: boolean;
}

export function StarterSection({ stocks, hinted = false }: StarterSectionProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const closed = useMarket()?.status === 'closed';
    if (stocks.length === 0) return null;

    return (
        <Section
            title={t(closed ? 'discover.suggestedClosed' : 'discover.suggested')}
            onAction={() => router.navigate('/markets')}
        >
            {hinted && (
                <Text style={[type('label'), styles.hint, textStart, { color: palette.textWeak }]}>
                    {t('portfolio.starHint')}
                </Text>
            )}
            {stocks.map((stock) => (
                <StockRow key={stock.symbol} stock={stock} />
            ))}
        </Section>
    );
}

const styles = StyleSheet.create({
    hint: { fontWeight: '400', paddingHorizontal: 16, paddingBottom: 4 }
});
