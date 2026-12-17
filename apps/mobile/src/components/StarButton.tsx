import { useIsWatched, useToggleWatched } from '@trading/core/react';
import { Alert, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/lib/theme';
import { StarIcon } from './icons';

export function StarButton({ symbol, name }: { symbol: string; name: string }) {
    const palette = useTheme();
    const watched = useIsWatched(symbol);
    const toggle = useToggleWatched();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: watched }}
            accessibilityLabel={
                watched ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`
            }
            onPress={() => {
                toggle(symbol).catch(() => Alert.alert('Could not update your watchlist'));
            }}
            style={({ pressed }) => [styles.button, { opacity: pressed ? 0.6 : 1 }]}
        >
            <StarIcon color={watched ? palette.starActive : palette.textWeak} filled={watched} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }
});
