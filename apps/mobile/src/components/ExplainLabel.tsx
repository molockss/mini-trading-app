import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { InfoIcon } from './icons';
import { Sheet } from './Sheet';
import { Text } from './Text';

type ExplainedTerm = 'previousClose' | 'marketCap' | 'volume' | 'dayRange' | 'yearRange';

const TOUCH_PADDING = 14;

interface ExplainLabelProps {
    term: ExplainedTerm;
    variant?: 'label' | 'caption';
    accessibilityLabel?: string;
}

export function ExplainLabel({ term, variant = 'label', accessibilityLabel }: ExplainLabelProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const [open, setOpen] = useState(false);
    const label = t(`detail.${term}`);
    const title = t('explain.about', { term: t(`explain.term.${term}`) });

    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel ?? label}
                accessibilityHint={title}
                hitSlop={TOUCH_PADDING}
                onPress={() => setOpen(true)}
                style={({ pressed }) => [styles.label, { opacity: pressed ? 0.6 : 1 }]}
            >
                <Text style={[type(variant), { color: palette.textWeak }]}>{label}</Text>
                <InfoIcon color={palette.textWeak} />
            </Pressable>
            <Sheet title={title} visible={open} onClose={() => setOpen(false)}>
                <Text style={[type('body'), textStart, { color: palette.textWeak }]}>
                    {t(`explain.${term}`)}
                </Text>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => setOpen(false)}
                    style={({ pressed }) => [
                        styles.dismiss,
                        { borderColor: palette.border, opacity: pressed ? 0.6 : 1 }
                    ]}
                >
                    <Text style={[type('label'), { color: palette.primary }]}>
                        {t('explain.gotIt')}
                    </Text>
                </Pressable>
            </Sheet>
        </>
    );
}

const styles = StyleSheet.create({
    label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    dismiss: {
        height: 48,
        marginTop: 4,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.md,
        borderWidth: StyleSheet.hairlineWidth
    }
});
