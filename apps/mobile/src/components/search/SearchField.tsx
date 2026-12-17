import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { SearchIcon } from '../icons';

interface SearchFieldProps {
    value: string;
    active: boolean;
    onChangeText: (next: string) => void;
    onFocus: () => void;
    onBlur: () => void;
    onCancel: () => void;
}

export function SearchField({
    value,
    active,
    onChangeText,
    onFocus,
    onBlur,
    onCancel
}: SearchFieldProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();

    return (
        <View style={styles.row}>
            <View style={[styles.field, { backgroundColor: palette.surfaceSunken }]}>
                <SearchIcon color={palette.textWeak} />
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    placeholder={t('list.searchPlaceholder')}
                    placeholderTextColor={palette.textWeak}
                    accessibilityLabel={t('list.search')}
                    autoCapitalize="none"
                    autoCorrect={false}
                    clearButtonMode="while-editing"
                    returnKeyType="search"
                    style={[type('body'), styles.input, textStart, { color: palette.text }]}
                />
            </View>
            {active && (
                <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                        Keyboard.dismiss();
                        onCancel();
                    }}
                    style={({ pressed }) => [styles.cancel, { opacity: pressed ? 0.6 : 1 }]}
                >
                    <Text style={[type('label'), { color: palette.primary }]}>
                        {t('discover.cancel')}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 8 },
    cancel: { height: 44, justifyContent: 'center', paddingStart: 12 },
    field: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 44,
        paddingHorizontal: 12,
        borderRadius: radii.md
    },
    input: { flex: 1, paddingVertical: 0, lineHeight: undefined }
});
