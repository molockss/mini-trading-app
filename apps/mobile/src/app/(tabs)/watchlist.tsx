import { useTranslate } from '@trading/core/react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WatchedStockList } from '@/components/list/WatchedStockList';
import { ScreenHeader } from '@/components/ScreenHeader';
import { fonts, useTextStart, useTheme } from '@/lib/theme';
import { Text } from '@/components/Text';

export default function WatchlistScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <Text
                accessibilityRole="header"
                style={[styles.title, textStart, { color: palette.text }]}
            >
                {t('nav.watchlist')}
            </Text>
            <WatchedStockList />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    title: {
        fontFamily: fonts.display,
        fontSize: 20,
        lineHeight: 28,
        paddingHorizontal: 16,
        paddingVertical: 8
    }
});
