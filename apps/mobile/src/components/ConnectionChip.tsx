import type { ConnectionStatus } from '@trading/core';
import { useConnectionStatus, useTranslate } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import type { MessageKey } from '@trading/translations';
import { StyleSheet, View } from 'react-native';
import { type } from '@/lib/theme';
import { Text } from './Text';

export const STATUS_LABELS: Record<ConnectionStatus, MessageKey> = {
    idle: 'status.offline',
    connecting: 'status.connecting',
    live: 'status.live',
    reconnecting: 'status.reconnecting'
};

export function ConnectionChip({ palette }: { palette: ThemeColors }) {
    const t = useTranslate();
    const status = useConnectionStatus();
    const color = {
        idle: palette.stale,
        connecting: palette.stale,
        live: palette.live,
        reconnecting: palette.warning
    }[status];

    return (
        <View accessibilityRole="text" accessibilityLiveRegion="polite" style={styles.chip}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text style={[type('label'), { color: palette.textWeak }]}>
                {t(STATUS_LABELS[status])}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 }
});
