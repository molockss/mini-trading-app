import { OVERVIEW_LIST_SIZE } from '@trading/core';
import { useQuery } from '@tanstack/react-query';
import {
    marketStatusQuery,
    useMarketClient,
    useMarketOverview,
    useTranslate
} from '@trading/core/react';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { listRoute } from '@/lib/listPreset';
import type { MoverList } from '@/lib/movers';
import { MOVER_LABELS, MOVER_LISTS, MOVER_SORTS, moverEmptyLabel } from '@/lib/movers';
import { Section } from '../Section';
import { Segmented } from '../Segmented';
import { Message, SkeletonRows } from '../States';
import { StockRow } from '../StockRow';

export function TopMovers() {
    const t = useTranslate();
    const overview = useMarketOverview();
    const { api } = useMarketClient();
    const market = useQuery(marketStatusQuery(api));
    const [shown, setShown] = useState<MoverList>('gainers');
    const stocks = overview.data?.[shown];

    function rows() {
        if (!stocks) {
            return overview.isError ? (
                <Message
                    title={t('error.prices')}
                    actionLabel={t('error.retry')}
                    onAction={() => void overview.refetch()}
                />
            ) : (
                <SkeletonRows rows={OVERVIEW_LIST_SIZE} />
            );
        }
        if (stocks.length === 0) {
            const closed = market.data?.status === 'closed';
            return <Message title={t(moverEmptyLabel(shown, closed))} />;
        }
        return stocks.map((stock) => <StockRow key={stock.symbol} stock={stock} />);
    }

    return (
        <Section
            title={t('discover.topMovers')}
            onAction={() => router.push(listRoute({ sort: MOVER_SORTS[shown] }))}
        >
            <View style={styles.tabs}>
                <Segmented
                    label={t('discover.topMovers')}
                    options={MOVER_LISTS.map((list) => ({
                        value: list,
                        label: t(MOVER_LABELS[list])
                    }))}
                    value={shown}
                    onChange={setShown}
                />
            </View>
            {rows()}
        </Section>
    );
}

const styles = StyleSheet.create({
    tabs: { paddingHorizontal: 16, paddingBottom: 4 }
});
