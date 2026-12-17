import { formatPrice } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { StyleSheet, Text, View } from 'react-native';
import { tabular, type, useTheme } from '@/lib/theme';

interface RangeBarProps {
    label: string;
    low: number;
    high: number;
    current: number;
}

export function RangeBar({ label, low, high, current }: RangeBarProps) {
    const palette = useTheme();
    const t = useTranslate();
    const floor = Math.min(low, current);
    const ceiling = Math.max(high, current);
    const position = ceiling === floor ? 50 : ((current - floor) / (ceiling - floor)) * 100;
    const caption = [type('caption'), tabular, { color: palette.textWeak }];

    return (
        <View
            accessible
            accessibilityLabel={t('detail.rangeLabel', {
                label,
                low: formatPrice(floor),
                high: formatPrice(ceiling),
                now: formatPrice(current)
            })}
            style={styles.range}
        >
            <View style={styles.labels}>
                <Text style={caption}>{formatPrice(floor)}</Text>
                <Text style={caption}>{label}</Text>
                <Text style={caption}>{formatPrice(ceiling)}</Text>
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
    labels: { flexDirection: 'row', justifyContent: 'space-between' },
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
