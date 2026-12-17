import { useTranslate } from '@trading/core/react';
import { StyleSheet, Text } from 'react-native';
import { suggestedStocks } from '@/lib/movers';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { useMarketOverview } from '@/lib/useMarketOverview';
import { StockRow } from './StockRow';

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
