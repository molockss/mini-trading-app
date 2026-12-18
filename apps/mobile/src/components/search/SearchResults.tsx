import type { StockSearch } from '@trading/core/react';
import { formatCount, hasMoreResults } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { listRoute } from '@/lib/listPreset';
import { LinkRow } from '../LinkRow';
import { Message, SkeletonRows } from '../States';
import { NoMatches } from './NoMatches';
import { ResultRow } from './ResultRow';

const LOADING_ROWS = 6;

interface SearchResultsProps {
    search: StockSearch;
    onOpen: (symbol: string) => void;
    onSuggest: (name: string) => void;
}

export function SearchResults({ search, onOpen, onSuggest }: SearchResultsProps) {
    const t = useTranslate();
    const { query, results, total } = search;

    if (search.failed) {
        return (
            <Message
                title={t('discover.searchFailed')}
                actionLabel={t('error.retry')}
                onAction={search.retry}
            />
        );
    }
    if (results.length === 0) {
        return search.settled ? (
            <NoMatches query={query} suggestion={search.suggestion} onSuggest={onSuggest} />
        ) : (
            <SkeletonRows rows={LOADING_ROWS} />
        );
    }

    return (
        <>
            {results.map((stock) => (
                <ResultRow key={stock.symbol} stock={stock} onOpen={onOpen} />
            ))}
            {hasMoreResults(total) && (
                <View style={styles.more}>
                    <LinkRow
                        label={t('discover.showAllResults', { count: formatCount(total) })}
                        onPress={() => router.push(listRoute({ q: query }))}
                    />
                </View>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    more: { paddingTop: 16 }
});
