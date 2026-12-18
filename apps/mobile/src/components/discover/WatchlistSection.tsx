import { useTranslate, useWatchedStocks } from '@trading/core/react';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { listRoute } from '@/lib/listPreset';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { Section } from '../Section';
import { SkeletonRows } from '../States';
import { StockRow } from '../StockRow';
import { SuggestedStocks } from '../SuggestedStocks';
import { Text } from '../Text';

const PREVIEW_ROWS = 5;

export function WatchlistSection() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const watched = useWatchedStocks();
    const stocks = watched.waiting || watched.failed ? undefined : watched.stocks;
    const [openedEmpty, setOpenedEmpty] = useState<boolean>();
    if (stocks && openedEmpty === undefined) setOpenedEmpty(stocks.length === 0);
    const watching = stocks !== undefined && stocks.length > 0;

    function rows() {
        if (!stocks) return <SkeletonRows rows={1} />;
        if (openedEmpty) return <SuggestedStocks />;
        return stocks
            .slice(0, PREVIEW_ROWS)
            .map((stock) => <StockRow key={stock.symbol} stock={stock} />);
    }

    return (
        <Section
            title={t('nav.watchlist')}
            {...(watching ? { onAction: () => router.push(listRoute({ watching: true })) } : {})}
        >
            {openedEmpty && (
                <Text style={[type('body'), styles.empty, textStart, { color: palette.textWeak }]}>
                    {t('watchlist.emptyBody')}
                </Text>
            )}
            {rows()}
        </Section>
    );
}

const styles = StyleSheet.create({
    empty: { paddingHorizontal: 16 }
});
