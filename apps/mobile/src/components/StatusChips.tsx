import { connectionNotice } from '@trading/core';
import { useConnectionStatus } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/lib/theme';
import { ConnectionChip } from './ConnectionChip';
import { MarketChip } from './MarketChip';

export function StatusChips({ align = 'start' }: { align?: 'start' | 'end' }) {
    const palette = useTheme();
    const status = useConnectionStatus();

    return (
        <View
            style={[styles.chips, { justifyContent: align === 'end' ? 'flex-end' : 'flex-start' }]}
        >
            {connectionNotice(status) && <ConnectionChip palette={palette} />}
            <MarketChip palette={palette} />
        </View>
    );
}

const styles = StyleSheet.create({
    chips: {
        flexShrink: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 12,
        rowGap: 4
    }
});
