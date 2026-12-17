import { useTranslate } from '@trading/core/react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, type, useTextStart, useTheme } from '@/lib/theme';

interface SectionProps {
    title: string;
    onAction?: () => void;
    actionLabel?: string;
    children: ReactNode;
}

export function Section({ title, onAction, actionLabel, children }: SectionProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const action = actionLabel ?? t('discover.seeAll');

    return (
        <View>
            <View style={styles.head}>
                <Text
                    accessibilityRole="header"
                    style={[styles.title, textStart, { color: palette.text }]}
                >
                    {title}
                </Text>
                {onAction && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${action}, ${title}`}
                        onPress={onAction}
                        style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
                    >
                        <Text style={[type('label'), { color: palette.primary }]}>{action}</Text>
                    </Pressable>
                )}
            </View>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    head: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 44,
        paddingStart: 16,
        paddingEnd: 4
    },
    title: { flex: 1, fontFamily: fonts.display, fontSize: 17, lineHeight: 24 },
    action: { minWidth: 44, height: 44, justifyContent: 'center', paddingHorizontal: 12 }
});
