import type { ConnectionStatus } from '@trading/core';
import { useConnectionStatus } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import { StyleSheet, Text, View } from 'react-native';
import { type } from '@/lib/theme';

const LABELS: Record<ConnectionStatus, string> = {
    idle: 'Offline',
    connecting: 'Connecting',
    live: 'Live',
    reconnecting: 'Reconnecting'
};

export function ConnectionChip({ palette }: { palette: ThemeColors }) {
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
            <Text style={[type('label'), { color: palette.textWeak }]}>{LABELS[status]}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 }
});
