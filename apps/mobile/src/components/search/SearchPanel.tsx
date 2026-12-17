import { useRecentSearches } from '@trading/core/react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { useDebounced } from '@/lib/hooks';
import { SEARCH_DELAY_MS } from '@/lib/search';
import { RecentSearches } from './RecentSearches';
import { SearchResults } from './SearchResults';

export function SearchPanel({ query }: { query: string }) {
    const typed = query.trim();
    const settled = useDebounced(typed, SEARCH_DELAY_MS);
    const term = typed === '' ? '' : settled;
    const { add } = useRecentSearches();

    function open(symbol: string) {
        void add(symbol);
        router.push({ pathname: '/stocks/[symbol]', params: { symbol } });
    }

    return (
        <ScrollView
            key={term}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.content}
        >
            {term === '' ? (
                <RecentSearches onOpen={open} />
            ) : (
                <SearchResults term={term} onOpen={open} />
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: 24 }
});
