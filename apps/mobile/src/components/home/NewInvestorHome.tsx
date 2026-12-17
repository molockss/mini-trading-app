import { useTranslate, useWatchlist } from '@trading/core/react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { MAX_SUGGESTIONS, starterStocks } from '@/lib/movers';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { useMarketOverview } from '@/lib/useMarketOverview';
import { useWatchedStocks } from '@/lib/useWatchedStocks';
import { Section } from '../Section';
import { Note, SkeletonRows } from '../States';
import { StockRow } from '../StockRow';
import { FirstStepCard } from './FirstStepCard';
import { PortfolioBalance } from './PortfolioBalance';

export function NewInvestorHome() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const { symbols, hydrated } = useWatchlist();
    const watched = useWatchedStocks();
    const overview = useMarketOverview();
    const following = symbols.length > 0;
    const shown = Math.min(symbols.length, MAX_SUGGESTIONS);
    const starters = starterStocks(overview.data, symbols);
    const { refreshing, onRefresh } = useRefresh(() =>
        Promise.all([overview.refetch(), following ? watched.refetch() : undefined])
    );

    function suggestions() {
        if (!hydrated || overview.isPending) return <SkeletonRows rows={MAX_SUGGESTIONS} />;
        if (starters.length === 0) return following ? null : <FirstStepCard />;
        return (
            <Section title={t('discover.suggested')} onAction={() => router.navigate('/markets')}>
                {!following && (
                    <Text
                        style={[type('label'), styles.hint, textStart, { color: palette.textWeak }]}
                    >
                        {t('portfolio.starHint')}
                    </Text>
                )}
                {starters.map((stock) => (
                    <StockRow key={stock.symbol} stock={stock} />
                ))}
            </Section>
        );
    }

    return (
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
                    {watched.stocks ? (
                        watched.stocks
                            .slice(0, MAX_SUGGESTIONS)
                            .map((stock) => <StockRow key={stock.symbol} stock={stock} />)
                    ) : (
                        <SkeletonRows rows={shown} />
                    )}
                </Section>
            )}
            {suggestions()}
            <Note>{t('disclaimer.text')}</Note>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    content: { gap: 16, paddingBottom: 24 },
    hint: { fontWeight: '400', paddingHorizontal: 16, paddingBottom: 4 }
});
