import { formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { StyleSheet, View } from 'react-native';
import { tabular, type, useTheme } from '@/lib/theme';
import { ExplainLabel } from './ExplainLabel';
import { Text } from './Text';

interface RangeBarProps {
    term: 'dayRange' | 'yearRange';
    low: number;
    high: number;
    current: number;
}

export function RangeBar({ term, low, high, current }: RangeBarProps) {
    const palette = useTheme();
    const t = useTranslate();
    const floor = Math.min(low, current);
    const ceiling = Math.max(high, current);
    const position = ceiling === floor ? 50 : ((current - floor) / (ceiling - floor)) * 100;
    const caption = [type('caption'), tabular, { color: palette.textWeak }];

    return (
        <View style={styles.range}>
            <View style={styles.labels}>
                <Text accessibilityElementsHidden importantForAccessibility="no" style={caption}>
                    {formatPrice(floor)}
                </Text>
                <ExplainLabel
                    term={term}
                    variant="caption"
                    accessibilityLabel={t('detail.rangeLabel', {
                        label: t(`detail.${term}`),
                        low: formatPrice(floor),
                        high: formatPrice(ceiling),
                        now: formatPrice(current)
                    })}
                />
                <Text accessibilityElementsHidden importantForAccessibility="no" style={caption}>
                    {formatPrice(ceiling)}
                </Text>
            </View>
            <View style={[styles.track, { backgroundColor: palette.surfaceSunken }]}>
                <View
                    style={[
                        styles.marker,
                        {
                            left: `${position}%`,
                            backgroundColor: palette.primary,
                            borderColor: palette.surface
                        }
                    ]}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    range: { paddingVertical: 12, direction: 'ltr' },
    labels: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    track: { height: 6, borderRadius: radii.full, marginTop: 10, marginHorizontal: 7 },
    marker: {
        position: 'absolute',
        top: -4,
        width: 14,
        height: 14,
        marginLeft: -7,
        borderRadius: 7,
        borderWidth: 2
    }
});
