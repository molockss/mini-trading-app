import type { Period } from '@trading/core';
import { PERIODS } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { Pressable, StyleSheet, View } from 'react-native';
import { type, useTheme } from '@/lib/theme';
import { Text } from './Text';

interface PeriodSelectorProps {
    value: Period;
    onChange(next: Period): void;
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
    const palette = useTheme();
    const t = useTranslate();
    return (
        <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('detail.chartPeriod')}
            style={styles.group}
        >
            {PERIODS.map((period) => {
                const selected = period === value;
                return (
                    <Pressable
                        key={period}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={t(`period.${period}.change`)}
                        onPress={() => onChange(period)}
                        style={[
                            styles.option,
                            { backgroundColor: selected ? palette.brand : 'transparent' }
                        ]}
                    >
                        <Text
                            style={[
                                type('label'),
                                { color: selected ? palette.brandForeground : palette.textWeak }
                            ]}
                        >
                            {t(`period.${period}.short`)}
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
        paddingHorizontal: 8,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.full
    }
});
