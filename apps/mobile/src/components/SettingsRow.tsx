import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { CheckIcon } from './icons';
import { Text } from './Text';

interface SettingsRowProps {
    label: string;
    value?: string;
    selected?: boolean;
    action?: boolean;
    disabled?: boolean;
    onPress?: () => void;
    onToggle?: (next: boolean) => void;
    toggled?: boolean;
}

export function SettingsRow({
    label,
    value,
    selected,
    action,
    disabled,
    onPress,
    onToggle,
    toggled
}: SettingsRowProps) {
    const palette = useTheme();
    const textStart = useTextStart();
    const content = (
        <>
            <Text
                style={[
                    type('body'),
                    styles.label,
                    textStart,
                    { color: action ? palette.primary : palette.text }
                ]}
            >
                {label}
            </Text>
            {value !== undefined && (
                <Text
                    numberOfLines={1}
                    style={[type('body'), styles.value, { color: palette.textWeak }]}
                >
                    {value}
                </Text>
            )}
            {selected && <CheckIcon color={palette.primary} />}
            {onToggle && (
                <Switch
                    accessibilityLabel={label}
                    value={toggled}
                    onValueChange={onToggle}
                    disabled={disabled}
                />
            )}
        </>
    );

    if (!onPress) {
        return (
            <View accessible={!onToggle} style={styles.row}>
                {content}
            </View>
        );
    }

    return (
        <Pressable
            accessibilityRole={action ? 'button' : 'radio'}
            accessibilityState={action ? { disabled } : { selected: selected === true }}
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                { backgroundColor: pressed ? palette.surfaceSunken : 'transparent' },
                { opacity: disabled ? 0.5 : 1 }
            ]}
        >
            {content}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 48,
        paddingHorizontal: 16,
        paddingVertical: 8
    },
    label: { flex: 1 },
    value: { flexShrink: 1, writingDirection: 'ltr' }
});
