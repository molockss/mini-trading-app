import { useLocale, useTranslate } from '@trading/core/react';
import { brand, radii } from '@trading/tokens';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { TOOLS_BUTTON_CLEARANCE } from '@/lib/expoGo';
import { fonts, useDirection, useTheme } from '@/lib/theme';
import { BrandMark } from './BrandMark';
import { GearIcon } from './icons';
import { StaleStrip } from './StaleStrip';
import { Text } from './Text';

export function ScreenHeader() {
    const palette = useTheme();
    const locale = useLocale();
    const t = useTranslate();
    const clearance = useDirection() === 'ltr' ? TOOLS_BUTTON_CLEARANCE : 0;

    return (
        <>
            <View style={styles.header}>
                <View
                    accessible
                    accessibilityRole="header"
                    accessibilityLabel={locale === 'ar' ? brand.arabicName : brand.name}
                    style={styles.brand}
                >
                    <View style={[styles.badge, { backgroundColor: palette.brand }]}>
                        <BrandMark
                            size={22}
                            bowl={palette.brandForeground}
                            dot={palette.brandAccent}
                        />
                    </View>
                    <Text style={[styles.latin, { color: palette.text }]}>
                        {brand.name.toUpperCase()}
                    </Text>
                    <Text style={[styles.arabic, { color: palette.textWeak }]}>
                        {brand.arabicName}
                    </Text>
                </View>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('settings.title')}
                    onPress={() => router.push('/settings')}
                    style={({ pressed }) => [
                        styles.settings,
                        { marginEnd: clearance, opacity: pressed ? 0.6 : 1 }
                    ]}
                >
                    <GearIcon color={palette.textWeak} />
                </Pressable>
            </View>
            <StaleStrip />
        </>
    );
}

const styles = StyleSheet.create({
    badge: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.md
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingStart: 16,
        paddingEnd: 6,
        height: 56
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    settings: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    latin: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28, letterSpacing: 0.5 },
    arabic: { fontFamily: fonts.displayMedium, fontSize: 20, lineHeight: 28 }
});
