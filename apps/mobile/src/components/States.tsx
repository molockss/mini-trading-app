import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type, useTheme } from '@/lib/theme';
import { Text } from './Text';

interface MessageProps {
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    icon?: ReactNode;
    prominent?: boolean;
}

export function Message({
    title,
    description,
    actionLabel,
    onAction,
    icon,
    prominent = false
}: MessageProps) {
    const palette = useTheme();
    return (
        <View
            style={[
                styles.message,
                prominent && [
                    styles.card,
                    { backgroundColor: palette.surface, borderColor: palette.border }
                ]
            ]}
        >
            {icon}
            <Text style={[type('bodyStrong'), styles.center, { color: palette.text }]}>
                {title}
            </Text>
            {description && (
                <Text style={[type('body'), styles.center, { color: palette.textWeak }]}>
                    {description}
                </Text>
            )}
            {actionLabel && onAction && (
                <Pressable
                    accessibilityRole="button"
                    onPress={onAction}
                    style={({ pressed }) => [
                        styles.action,
                        prominent && [styles.button, { backgroundColor: palette.brand }],
                        { opacity: pressed ? 0.6 : 1 }
                    ]}
                >
                    <Text
                        style={[
                            type('label'),
                            { color: prominent ? palette.brandForeground : palette.primary }
                        ]}
                    >
                        {actionLabel}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

export function Note({ children }: { children: string }) {
    const palette = useTheme();
    return (
        <Text style={[type('caption'), styles.note, { color: palette.textWeak }]}>{children}</Text>
    );
}

export function SkeletonRows({ rows = 8, label }: { rows?: number; label?: string }) {
    const palette = useTheme();
    const t = useTranslate();
    const block = { backgroundColor: palette.skeleton };
    return (
        <View accessible accessibilityLabel={label ?? t('list.loading')}>
            {Array.from({ length: rows }, (_, index) => (
                <View key={index} style={styles.skeletonRow}>
                    <View style={styles.lines}>
                        <View style={[styles.line, block, { width: 120 }]} />
                        <View style={[styles.line, block, { width: 56, height: 12 }]} />
                    </View>
                    <View style={[styles.line, block, { width: 64 }]} />
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    message: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 32 },
    card: {
        margin: 16,
        paddingVertical: 32,
        paddingHorizontal: 24,
        borderRadius: radii.lg,
        borderWidth: StyleSheet.hairlineWidth
    },
    button: { marginTop: 8, paddingHorizontal: 24, borderRadius: radii.full },
    center: { textAlign: 'center' },
    action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
    skeletonRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        height: 68,
        paddingHorizontal: 16
    },
    lines: { flex: 1, gap: 8 },
    line: { height: 16, borderRadius: radii.sm },
    note: { textAlign: 'center', paddingVertical: 20, paddingHorizontal: 24 }
});
