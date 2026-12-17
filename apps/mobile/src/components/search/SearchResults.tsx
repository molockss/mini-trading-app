import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { formatCount } from '@/lib/listLabels';
import { listRoute } from '@/lib/listPreset';
import { hasMoreResults, topResults } from '@/lib/search';
import { useStockPages } from '@/lib/useStockPages';
import { LinkRow } from '../LinkRow';
import { Message, SkeletonRows } from '../States';
import { ResultRow } from './ResultRow';

const LOADING_ROWS = 6;

interface SearchResultsProps {
    term: string;
    onOpen: (symbol: string) => void;
}

export function SearchResults({ term, onOpen }: SearchResultsProps) {
    const t = useTranslate();
    const { stocks, total = 0, failed, retry } = useStockPages({ q: term }, { keepPrevious: true });

    if (failed) {
        return (
            <Message
                title={t('discover.searchFailed')}
                actionLabel={t('error.retry')}
                onAction={retry}
            />
        );
    }
    if (!stocks) return <SkeletonRows rows={LOADING_ROWS} />;
    if (stocks.length === 0) {
        return (
            <Message
                title={t('list.noMatchesFor', { query: term })}
                description={t('discover.tryTicker')}
            />
        );
    }

    return (
        <>
            {topResults(stocks).map((stock) => (
                <ResultRow key={stock.symbol} stock={stock} onOpen={onOpen} />
            ))}
            {hasMoreResults(total) && (
                <View style={styles.more}>
                    <LinkRow
                        label={t('discover.showAllResults', { count: formatCount(total) })}
                        onPress={() => router.push(listRoute({ q: term }))}
                    />
                </View>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    more: { paddingTop: 16 }
});
