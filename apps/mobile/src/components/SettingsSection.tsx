import { radii } from '@trading/tokens';
import type { ReactNode } from 'react';
import { Children, Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';

export function SettingsSection({ label, children }: { label: string; children: ReactNode }) {
    const palette = useTheme();
    const textStart = useTextStart();

    return (
        <View style={styles.section}>
            <Text
                accessibilityRole="header"
                style={[type('label'), styles.label, textStart, { color: palette.textWeak }]}
            >
                {label}
            </Text>
            <View
                style={[
                    styles.group,
                    { backgroundColor: palette.surface, borderColor: palette.border }
                ]}
            >
                {Children.toArray(children).map((child, index) => (
                    <Fragment key={index}>
                        {index > 0 && (
                            <View style={[styles.separator, { backgroundColor: palette.border }]} />
                        )}
                        {child}
                    </Fragment>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    section: { gap: 8 },
    label: { paddingHorizontal: 16 },
    group: { borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
    separator: { height: StyleSheet.hairlineWidth, marginStart: 16 }
});
