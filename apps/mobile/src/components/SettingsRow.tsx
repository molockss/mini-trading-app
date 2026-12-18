import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { CheckIcon } from './icons';
import { Text } from './Text';

interface SettingsRowProps {
    label: string;
    hint?: string;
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
    hint,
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
            <View style={styles.label}>
                <Text
                    style={[
                        type('body'),
                        textStart,
                        { color: action ? palette.primary : palette.text }
                    ]}
                >
                    {label}
                </Text>
                {hint !== undefined && (
                    <Text style={[type('label'), textStart, { color: palette.textWeak }]}>
                        {hint}
                    </Text>
                )}
            </View>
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
                    accessibilityHint={hint}
                    value={toggled}
                    onValueChange={onToggle}
                    disabled={disabled}
                    style={styles.toggle}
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
            accessibilityHint={hint}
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
    label: { flex: 1, gap: 2 },
    toggle: { alignSelf: 'center' },
    value: { flexShrink: 1, writingDirection: 'ltr' }
});
