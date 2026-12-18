import { useConnectionStatus, useLocale, useTranslate } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { pausedTitle, staleReason, useStaleBanner } from '@/lib/stale';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { ClockIcon } from './icons';
import { Text } from './Text';

export function StaleStrip() {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();
    const status = useConnectionStatus();
    const banner = useStaleBanner();
    if (!banner) return null;

    const paused = banner.kind === 'paused';
    const since = paused ? banner.since : null;
    const title = !paused
        ? t('connection.backLive')
        : since === null
          ? t('connection.notLive')
          : pausedTitle(since, locale, t);
    const color = paused ? palette.warning : palette.positive;

    return (
        <View
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
                styles.strip,
                { backgroundColor: paused ? palette.warningSubtle : palette.positiveSubtle }
            ]}
        >
            <ClockIcon color={color} />
            <View style={styles.text}>
                <Text style={[type('label'), styles.title, textStart, { color }]}>{title}</Text>
                {paused && (
                    <Text style={[type('caption'), textStart, { color }]}>
                        {staleReason(status, t)}
                    </Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    strip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 52,
        paddingHorizontal: 16,
        paddingVertical: 8
    },
    text: { flex: 1 },
    title: { fontWeight: '600' }
});
