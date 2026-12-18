import { MAX_SUGGESTIONS, suggestedStocks } from '@trading/core';
import {
    useMarketOverview,
    useTranslate,
    useWatchedStocks,
    useWatchlist
} from '@trading/core/react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { LiveRows } from '../LiveRows';
import { Section } from '../Section';
import { StarterSection } from '../StarterSection';
import { Note, SkeletonRows } from '../States';
import { StockRow } from '../StockRow';
import { FirstStepCard } from './FirstStepCard';
import { PortfolioBalance } from './PortfolioBalance';
import { Text } from '../Text';

export function NewInvestorHome() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const { symbols, hydrated } = useWatchlist();
    const watched = useWatchedStocks();
    const overview = useMarketOverview();
    const following = symbols.length > 0;
    const shown = Math.min(symbols.length, MAX_SUGGESTIONS);
    const starters = suggestedStocks(overview.data, symbols);
    const { refreshing, onRefresh } = useRefresh(() =>
        Promise.all([overview.refetch(), following ? watched.refetch() : undefined])
    );

    function suggestions() {
        if (!hydrated || overview.isPending) return <SkeletonRows rows={MAX_SUGGESTIONS} />;
        if (starters.length === 0) return following ? null : <FirstStepCard />;
        return <StarterSection stocks={starters} hinted={!following} />;
    }

    return (
        <LiveRows>
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={palette.textWeak}
                    />
                }
            >
                <PortfolioBalance value={0}>
                    <Text style={[type('label'), textStart, { color: palette.textWeak }]}>
                        {t('portfolio.nothingInvested')}
                    </Text>
                </PortfolioBalance>
                {following && (
                    <Section
                        title={t('portfolio.youFollow')}
                        onAction={() => router.navigate('/watchlist')}
                    >
                        {watched.waiting || watched.failed ? (
                            <SkeletonRows rows={shown} />
                        ) : (
                            watched.stocks
                                .slice(0, MAX_SUGGESTIONS)
                                .map((stock) => <StockRow key={stock.symbol} stock={stock} />)
                        )}
                    </Section>
                )}
                {suggestions()}
                <Note>{t('disclaimer.text')}</Note>
            </ScrollView>
        </LiveRows>
    );
}

const styles = StyleSheet.create({
    content: { gap: 16, paddingBottom: 24 }
});
