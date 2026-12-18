import { useTranslate } from '@trading/core/react';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Discover } from '@/components/discover/Discover';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchField } from '@/components/search/SearchField';
import { SearchPanel } from '@/components/search/SearchPanel';
import { StatusChips } from '@/components/StatusChips';
import { fonts, useTheme } from '@/lib/theme';
import { Text } from '@/components/Text';

export default function MarketsScreen() {
    const palette = useTheme();
    const t = useTranslate();
    const [query, setQuery] = useState('');
    const [focused, setFocused] = useState(false);
    const searching = focused || query.trim() !== '';

    return (
        <SafeAreaView edges={['top']} style={styles.screen}>
            <ScreenHeader />
            <View style={styles.heading}>
                <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
                    {t('nav.markets')}
                </Text>
                <StatusChips align="end" />
            </View>
            <SearchField
                value={query}
                active={searching}
                onChangeText={setQuery}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onCancel={() => setQuery('')}
            />
            <View style={[styles.screen, searching && styles.hidden]}>
                <Discover />
            </View>
            {searching && <SearchPanel query={query} onSuggest={setQuery} />}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    hidden: { display: 'none' },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 8
    },
    title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28 }
});
