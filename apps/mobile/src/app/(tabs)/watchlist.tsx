import { useTranslate, useWatchlist } from '@trading/core/react';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StarIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, useTextStart, useTheme } from '@/lib/theme';

export default function WatchlistScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const { symbols, hydrated } = useWatchlist();

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <Text
                accessibilityRole="header"
                style={[styles.title, textStart, { color: palette.text }]}
            >
                {t('nav.watchlist')}
            </Text>
            <StockList
                waiting={!hydrated}
                select={(stocks) => {
                    const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));
                    return symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []);
                }}
                empty={
                    <Message
                        icon={<StarIcon color={palette.textWeak} size={32} />}
                        title={t('watchlist.emptyTitle')}
                        description={t('watchlist.emptyBody')}
                        actionLabel={t('watchlist.browse')}
                        onAction={() => router.navigate('/markets')}
                    />
                }
            />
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
