import { useMarketOverview } from '@trading/core/react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useRefresh } from '@/lib/hooks';
import { useTheme } from '@/lib/theme';
import { LiveRows } from '../LiveRows';
import { AllStocksRow } from './AllStocksRow';
import { SectorChips } from './SectorChips';
import { TopMovers } from './TopMovers';
import { WatchlistSection } from './WatchlistSection';

export function Discover() {
    const palette = useTheme();
    const overview = useMarketOverview();
    const { refreshing, onRefresh } = useRefresh(() => overview.refetch());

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
                <WatchlistSection />
                <TopMovers />
                <SectorChips />
                <AllStocksRow />
            </ScrollView>
        </LiveRows>
    );
}

const styles = StyleSheet.create({
    content: { gap: 16, paddingBottom: 24 }
});
