import type { Period } from '@trading/core';
import { PERIODS } from '@trading/core';
import { radii } from '@trading/tokens';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type, useTheme } from '@/lib/theme';

export const PERIOD_LABELS: Record<Period, { short: string; change: string }> = {
    '1D': { short: '1D', change: 'past day' },
    '1W': { short: '1W', change: 'past week' },
    '1M': { short: '1M', change: 'past month' },
    '3M': { short: '3M', change: 'past 3 months' },
    '1Y': { short: '1Y', change: 'past year' },
    ALL: { short: 'All', change: 'past 5 years' }
};

export function PeriodSelector({
    value,
    onChange
}: {
    value: Period;
    onChange(next: Period): void;
}) {
    const palette = useTheme();
    return (
        <View accessibilityRole="radiogroup" accessibilityLabel="Chart period" style={styles.group}>
            {PERIODS.map((period) => {
                const selected = period === value;
                return (
                    <Pressable
                        key={period}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={PERIOD_LABELS[period].change}
                        onPress={() => onChange(period)}
                        style={[
                            styles.option,
                            { backgroundColor: selected ? palette.surfaceSunken : 'transparent' }
                        ]}
                    >
                        <Text
                            style={[
                                type('label'),
                                { color: selected ? palette.text : palette.textWeak }
                            ]}
                        >
                            {PERIOD_LABELS[period].short}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    group: { flexDirection: 'row', justifyContent: 'space-between' },
    option: {
        minWidth: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.full
    }
});
