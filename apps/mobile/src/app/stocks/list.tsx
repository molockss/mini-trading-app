import { useTranslate } from '@trading/core/react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PagedStockList } from '@/components/list/PagedStockList';
import { WatchedStockList } from '@/components/list/WatchedStockList';
import { StackHeader } from '@/components/StackHeader';
import { listTitle, parseListPreset } from '@/lib/listPreset';

export default function StockListScreen() {
    const t = useTranslate();
    const preset = parseListPreset(useLocalSearchParams());

    return (
        <View style={styles.screen}>
            <StackHeader title={listTitle(preset, t)} />
            {preset.watching ? <WatchedStockList /> : <PagedStockList preset={preset} />}
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 }
});
