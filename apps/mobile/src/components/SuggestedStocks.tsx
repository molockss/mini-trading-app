import { suggestedStocks } from '@trading/core';
import { useMarketOverview, useTranslate } from '@trading/core/react';
import { StyleSheet } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { StockRow } from './StockRow';
import { Text } from './Text';

export function SuggestedStocks() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const suggestions = suggestedStocks(useMarketOverview().data);
    if (suggestions.length === 0) return null;

    return (
        <>
            <Text
                accessibilityRole="header"
                style={[type('label'), styles.label, textStart, { color: palette.textWeak }]}
            >
                {t('discover.suggested')}
            </Text>
            {suggestions.map((stock) => (
                <StockRow key={stock.symbol} stock={stock} />
            ))}
        </>
    );
}

const styles = StyleSheet.create({
    label: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 }
});
