import { useTranslate } from '@trading/core/react';
import { radii } from '@trading/tokens';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchIcon } from '@/components/icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Message } from '@/components/States';
import { StockList } from '@/components/StockList';
import { fonts, type, useTextStart, useTheme } from '@/lib/theme';

export default function MarketsScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const [query, setQuery] = useState('');
    const term = query.trim().toLowerCase();

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <Text
                accessibilityRole="header"
                style={[styles.title, textStart, { color: palette.text }]}
            >
                {t('nav.markets')}
            </Text>
            <View style={[styles.search, { backgroundColor: palette.surfaceSunken }]}>
                <SearchIcon color={palette.textWeak} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={t('list.searchPlaceholder')}
                    placeholderTextColor={palette.textWeak}
                    accessibilityLabel={t('list.search')}
                    autoCapitalize="none"
                    autoCorrect={false}
                    clearButtonMode="while-editing"
                    returnKeyType="search"
                    style={[type('body'), styles.input, textStart, { color: palette.text }]}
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
                            title={t('list.noMatches')}
                            description={t('list.noMatchesFor', { query: query.trim() })}
                            actionLabel={t('list.clearSearch')}
                            onAction={() => setQuery('')}
                        />
                    ) : (
                        <Message title={t('list.none')} />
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
