import { radii } from '@trading/tokens';
import type { ReactNode } from 'react';
import { Children, Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { Text } from './Text';

interface SettingsSectionProps {
    label: string;
    intro?: string;
    hint?: string;
    children: ReactNode;
}

export function SettingsSection({ label, intro, hint, children }: SettingsSectionProps) {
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
            {intro !== undefined && (
                <Text
                    style={[type('caption'), styles.label, textStart, { color: palette.textWeak }]}
                >
                    {intro}
                </Text>
            )}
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
            {hint !== undefined && (
                <Text
                    style={[type('caption'), styles.label, textStart, { color: palette.textWeak }]}
                >
                    {hint}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    section: { gap: 8 },
    label: { paddingHorizontal: 16 },
    group: { borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
    separator: { height: StyleSheet.hairlineWidth, marginStart: 16 }
});
