import { useLocale, useTranslate } from '@trading/core/react';
import { otherLocale } from '@trading/translations';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSetLocale } from '@/lib/locale';
import { type, useDirection, useTextStart, useTheme } from '@/lib/theme';
import { ForwardIcon } from './icons';
import { SettingsSection } from './SettingsSection';
import { Text } from './Text';

interface TourRowProps {
    title: string;
    body: string;
    role: 'button' | 'link';
    onPress: () => void;
}

function TourRow({ title, body, role, onPress }: TourRowProps) {
    const palette = useTheme();
    const direction = useDirection();
    const textStart = useTextStart();

    return (
        <Pressable
            accessibilityRole={role}
            accessibilityLabel={title}
            accessibilityHint={body}
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                { backgroundColor: pressed ? palette.surfaceSunken : 'transparent' }
            ]}
        >
            <View style={styles.text}>
                <Text style={[type('body'), textStart, { color: palette.text }]}>{title}</Text>
                <Text style={[type('label'), textStart, { color: palette.textWeak }]}>{body}</Text>
            </View>
            <ForwardIcon color={palette.textWeak} direction={direction} />
        </Pressable>
    );
}

export function DeveloperNote({ onShowBreakIt }: { onShowBreakIt?: () => void }) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const setLocale = useSetLocale();
    const mirrored = useDirection() === 'rtl' && Platform.OS !== 'ios';
    const textStart = useTextStart();

    return (
        <SettingsSection label={t('note.title')}>
            <View style={styles.note}>
                <Text style={[type('body'), textStart, { color: palette.text }]}>
                    {t('note.p1')}
                </Text>
                <Text style={[type('body'), textStart, { color: palette.text }]}>
                    {t('note.p2')}
                </Text>
            </View>
            {onShowBreakIt && (
                <TourRow
                    role="button"
                    title={t('tour.breakTitle')}
                    body={t('tour.breakBody')}
                    onPress={onShowBreakIt}
                />
            )}
            <TourRow
                role="button"
                title={t('tour.languageTitle')}
                body={t('tour.languageBody')}
                onPress={() => setLocale(otherLocale(locale))}
            />
            <TourRow
                role="link"
                title={t('tour.searchTitle')}
                body={t('tour.searchBody')}
                onPress={() => router.navigate('/markets')}
            />
            <Text
                style={[
                    type('label'),
                    styles.sign,
                    { color: palette.textWeak, textAlign: mirrored ? 'left' : 'right' }
                ]}
            >
                {t('note.sign')}
            </Text>
        </SettingsSection>
    );
}

const styles = StyleSheet.create({
    note: { gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 10
    },
    text: { flex: 1, gap: 2 },
    sign: { paddingHorizontal: 16, paddingVertical: 12 }
});
