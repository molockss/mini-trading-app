import { radii } from '@trading/tokens';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, type, useTheme } from '@/lib/theme';

export default function MarketsScreen() {
    const palette = useTheme();
    const [query, setQuery] = useState('');
    const term = query.trim().toLowerCase();

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                Markets
            </Text>
            <View style={[styles.search, { backgroundColor: palette.surfaceSunken }]}>
                <SearchIcon color={palette.textWeak} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search name or ticker"
                    placeholderTextColor={palette.textWeak}
                    accessibilityLabel="Search stocks"
                    autoCapitalize="none"
                    autoCorrect={false}
                    clearButtonMode="while-editing"
                    returnKeyType="search"
                    style={[type('body'), styles.input, { color: palette.text }]}
                />
            </View>
            <StockList
                select={(stocks) =>
                    term
                        ? stocks.filter(
                              (stock) =>
                                  stock.name.toLowerCase().includes(term) ||
                                  stock.symbol.toLowerCase().includes(term)
                          )
                        : stocks
                }
                empty={
                    term ? (
                        <Message
                            title="No matches"
                            description={`Nothing matches "${query.trim()}".`}
                            actionLabel="Clear search"
                            onAction={() => setQuery('')}
                        />
                    ) : (
                        <Message title="No stocks to show" />
                    )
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
    },
    search: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 44,
        marginHorizontal: 16,
        marginBottom: 8,
        paddingHorizontal: 12,
        borderRadius: radii.md
    },
    input: { flex: 1, paddingVertical: 0, lineHeight: undefined }
});
