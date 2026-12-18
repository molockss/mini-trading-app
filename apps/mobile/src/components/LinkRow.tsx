import { radii } from '@trading/tokens';
import { Pressable, StyleSheet } from 'react-native';
import { tabular, type, useDirection, useTextStart, useTheme } from '@/lib/theme';
import { ForwardIcon } from './icons';
import { Text } from './Text';

interface LinkRowProps {
    label: string;
    detail?: string | undefined;
    onPress: () => void;
}

export function LinkRow({ label, detail, onPress }: LinkRowProps) {
    const palette = useTheme();
    const direction = useDirection();
    const textStart = useTextStart();

    return (
        <Pressable
            accessibilityRole="link"
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                { borderColor: palette.border, opacity: pressed ? 0.6 : 1 }
            ]}
        >
            <Text style={[type('bodyStrong'), styles.label, textStart, { color: palette.text }]}>
                {label}
                {detail !== undefined && (
                    <Text style={[type('body'), tabular, { color: palette.textWeak }]}>
                        {' · '}
                        {detail}
                    </Text>
                )}
            </Text>
            <ForwardIcon color={palette.textWeak} direction={direction} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 52,
        marginHorizontal: 16,
        paddingHorizontal: 16,
        borderRadius: radii.lg,
        borderWidth: 1
    },
    label: { flex: 1 }
});
