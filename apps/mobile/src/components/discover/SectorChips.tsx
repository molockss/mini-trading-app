import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCount } from '@/lib/listLabels';
import { listRoute } from '@/lib/listPreset';
import { tabular, type, useTheme } from '@/lib/theme';
import { useMarketOverview } from '@/lib/useMarketOverview';
import { Section } from '../Section';

const TOUCH_PADDING = 4;

export function SectorChips() {
    const palette = useTheme();
    const t = useTranslate();
    const sectors = useMarketOverview().data?.sectors;
    if (!sectors || sectors.length === 0) return null;

    return (
        <Section title={t('discover.sectors')}>
            <View style={styles.chips}>
                {sectors.map(({ id, count }) => (
                    <Pressable
                        key={id}
                        accessibilityRole="link"
                        hitSlop={TOUCH_PADDING}
                        onPress={() => router.push(listRoute({ sector: id }))}
                        style={({ pressed }) => [
                            styles.chip,
                            { borderColor: palette.border, opacity: pressed ? 0.6 : 1 }
                        ]}
                    >
                        <Text style={[type('label'), { color: palette.text }]}>
                            {t(`sector.${id}`)}
                        </Text>
                        <Text style={[type('label'), tabular, { color: palette.textWeak }]}>
                            {formatCount(count)}
                        </Text>
                    </Pressable>
                ))}
            </View>
        </Section>
    );
}

const styles = StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 36,
        paddingHorizontal: 12,
        borderRadius: radii.full,
        borderWidth: 1
    }
});
