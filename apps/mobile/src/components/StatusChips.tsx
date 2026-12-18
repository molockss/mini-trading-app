import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/lib/theme';
import { MarketChip } from './MarketChip';

export function StatusChips({ align = 'start' }: { align?: 'start' | 'end' }) {
    const palette = useTheme();

    return (
        <View
            style={[styles.chips, { justifyContent: align === 'end' ? 'flex-end' : 'flex-start' }]}
        >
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
