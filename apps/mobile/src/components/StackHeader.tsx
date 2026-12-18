import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOOLS_BUTTON_CLEARANCE } from '@/lib/expoGo';
import { fonts, useDirection, useTheme } from '@/lib/theme';
import { BackIcon } from './icons';
import { Text } from './Text';

export function StackHeader({ title }: { title?: string }) {
    const palette = useTheme();
    const direction = useDirection();
    const t = useTranslate();
    const insets = useSafeAreaInsets();

    return (
        <View style={[styles.header, { paddingTop: insets.top, backgroundColor: palette.surface }]}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('nav.back')}
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                style={({ pressed }) => [
                    styles.side,
                    {
                        marginStart: direction === 'rtl' ? TOOLS_BUTTON_CLEARANCE : 0,
                        opacity: pressed ? 0.6 : 1
                    }
                ]}
            >
                <BackIcon color={palette.text} direction={direction} />
            </Pressable>
            {title !== undefined && (
                <Text
                    accessibilityRole="header"
                    numberOfLines={1}
                    style={[styles.title, { color: palette.text }]}
                >
                    {title}
                </Text>
            )}
            <View style={styles.side} />
        </View>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
    side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: {
        flex: 1,
        textAlign: 'center',
        fontFamily: fonts.display,
        fontSize: 17,
        lineHeight: 24
    }
});
