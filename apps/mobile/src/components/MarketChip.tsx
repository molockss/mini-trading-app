import { useQuery } from '@tanstack/react-query';
import { marketStatusQuery, useMarketClient, useTranslate } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMinuteClock } from '@/lib/hooks';
import { marketChipLabel } from '@/lib/marketLabels';
import { type } from '@/lib/theme';
import { MarketHoursSheet } from './MarketHoursSheet';

const TOUCH_PADDING = 12;

export function MarketChip({ palette }: { palette: ThemeColors }) {
    const t = useTranslate();
    const { api } = useMarketClient();
    const market = useQuery(marketStatusQuery(api));
    const now = useMinuteClock();
    const [sheetOpen, setSheetOpen] = useState(false);

    if (!market.data) return null;
    const isOpen = market.data.status === 'open';

    return (
        <>
            <Pressable
                accessibilityRole="button"
                hitSlop={TOUCH_PADDING}
                onPress={() => setSheetOpen(true)}
                style={({ pressed }) => [styles.chip, { opacity: pressed ? 0.6 : 1 }]}
            >
                <View
                    style={[styles.dot, { backgroundColor: isOpen ? palette.live : palette.stale }]}
                />
                <Text style={[type('label'), styles.label, { color: palette.textWeak }]}>
                    {marketChipLabel(market.data, now, t)}
                </Text>
            </Pressable>
            <MarketHoursSheet
                market={market.data}
                visible={sheetOpen}
                onClose={() => setSheetOpen(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    label: { flexShrink: 1 }
});
