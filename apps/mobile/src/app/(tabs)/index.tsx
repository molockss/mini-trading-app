import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MarketHero } from '@/components/MarketHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, useTheme } from '@/lib/theme';

export default function MarketsScreen() {
    const palette = useTheme();
    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <StockList
                header={(stocks) => (
                    <>
                        <MarketHero stocks={stocks} />
                        <Text
                            accessibilityRole="header"
                            style={[styles.title, { color: palette.text }]}
                        >
                            All stocks
                        </Text>
                    </>
                )}
                empty={<Message title="No stocks to show" />}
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
        paddingBottom: 4
    }
});
