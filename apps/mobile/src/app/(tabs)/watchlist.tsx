import { useWatchlist } from '@trading/core/react';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StarIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, useTheme } from '@/lib/theme';

export default function WatchlistScreen() {
    const palette = useTheme();
    const { symbols, hydrated } = useWatchlist();

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                Watchlist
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
                        title="Your watchlist is empty"
                        description="Tap the star on any stock to follow it here."
                        actionLabel="Browse stocks"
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
