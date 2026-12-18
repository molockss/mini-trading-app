import { radii } from '@trading/tokens';
import { Pressable, StyleSheet, View } from 'react-native';
import { type, useTheme } from '@/lib/theme';
import { Text } from './Text';

interface SegmentedProps<Value extends string> {
    label: string;
    options: readonly { value: Value; label: string }[];
    value: Value;
    onChange: (next: Value) => void;
}

const TOUCH_PADDING = 4;

export function Segmented<Value extends string>({
    label,
    options,
    value,
    onChange
}: SegmentedProps<Value>) {
    const palette = useTheme();

    return (
        <View
            accessibilityRole="radiogroup"
            accessibilityLabel={label}
            style={[styles.track, { backgroundColor: palette.surfaceSunken }]}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        hitSlop={{ top: TOUCH_PADDING, bottom: TOUCH_PADDING }}
                        onPress={() => onChange(option.value)}
                        style={[
                            styles.segment,
                            { backgroundColor: selected ? palette.surface : 'transparent' }
                        ]}
                    >
                        <Text
                            numberOfLines={1}
                            style={[
                                type('label'),
                                { color: selected ? palette.text : palette.textWeak }
                            ]}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    track: { flexDirection: 'row', padding: 2, borderRadius: radii.md },
    segment: {
        flex: 1,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        borderRadius: radii.md - 2
    }
});
