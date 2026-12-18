import { useRecentSearches, useStockSearch } from '@trading/core/react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { LiveRows } from '../LiveRows';
import { RecentSearches } from './RecentSearches';
import { SearchResults } from './SearchResults';

interface SearchPanelProps {
    query: string;
    onSuggest: (name: string) => void;
}

export function SearchPanel({ query, onSuggest }: SearchPanelProps) {
    const search = useStockSearch(query);
    const { add } = useRecentSearches();

    function open(symbol: string) {
        void add(symbol);
        router.push({ pathname: '/stocks/[symbol]', params: { symbol } });
    }

    return (
        <LiveRows>
            <ScrollView
                key={search.query}
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentContainerStyle={styles.content}
            >
                {query.trim() === '' ? (
                    <RecentSearches onOpen={open} />
                ) : (
                    <SearchResults search={search} onOpen={open} onSuggest={onSuggest} />
                )}
            </ScrollView>
        </LiveRows>
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: 24 }
});
