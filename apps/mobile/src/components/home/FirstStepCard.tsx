import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { Text } from '../Text';

export function FirstStepCard() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();

    return (
        <View
            style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
            <Text style={[type('bodyStrong'), textStart, { color: palette.text }]}>
                {t('portfolio.firstStepTitle')}
            </Text>
            <Text style={[type('body'), textStart, { color: palette.textWeak }]}>
                {t('portfolio.firstStepBody')}
            </Text>
            <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate('/markets')}
                style={({ pressed }) => [
                    styles.action,
                    { backgroundColor: palette.primary, opacity: pressed ? 0.8 : 1 }
                ]}
            >
                <Text style={[type('label'), { color: palette.primaryForeground }]}>
                    {t('portfolio.firstStepAction')}
                </Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        margin: 16,
        padding: 16,
        gap: 8,
        borderRadius: radii.lg,
        borderWidth: StyleSheet.hairlineWidth
    },
    action: {
        height: 48,
        marginTop: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.md
    }
});
