import { useQuery } from '@tanstack/react-query';
import { marketStatusQuery, useLocale, useMarketClient, useTranslate } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import { typography } from '@trading/tokens';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { cappedFontScale } from '@/lib/fontScale';
import { useMinuteClock } from '@/lib/hooks';
import { marketChipLabel } from '@/lib/marketLabels';
import { type } from '@/lib/theme';
import { MarketHoursSheet } from './MarketHoursSheet';
import { Text } from './Text';

const TOUCH_PADDING = 12;
const DOT = 8;
const LABEL_LINE = typography.label.lineHeight;

export function MarketChip({ palette }: { palette: ThemeColors }) {
    const t = useTranslate();
    const locale = useLocale();
    const { api } = useMarketClient();
    const market = useQuery(marketStatusQuery(api));
    const now = useMinuteClock();
    const [sheetOpen, setSheetOpen] = useState(false);
    const { fontScale } = useWindowDimensions();
    const firstLine = LABEL_LINE * cappedFontScale(fontScale);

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
                    style={[
                        styles.dot,
                        {
                            marginTop: (firstLine - DOT) / 2,
                            backgroundColor: isOpen ? palette.live : palette.stale
                        }
                    ]}
                />
                <Text style={[type('label'), styles.label, { color: palette.textWeak }]}>
                    {marketChipLabel(market.data, now, locale, t)}
                </Text>
            </Pressable>
            <MarketHoursSheet
                market={market.data}
                now={now}
                visible={sheetOpen}
                onClose={() => setSheetOpen(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    chip: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, flexShrink: 1 },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
    label: { flexShrink: 1 }
});
