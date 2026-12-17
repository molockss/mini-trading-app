import type { StockSort } from '@trading/core';
import { STOCK_SORTS } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { SORT_LABELS } from '@/lib/listPreset';
import { SettingsRow } from './SettingsRow';
import { Sheet } from './Sheet';

interface SortSheetProps {
    value: StockSort;
    visible: boolean;
    onChange: (next: StockSort) => void;
    onClose: () => void;
}

export function SortSheet({ value, visible, onChange, onClose }: SortSheetProps) {
    const t = useTranslate();

    return (
        <Sheet title={t('discover.sort')} visible={visible} onClose={onClose}>
            <View accessibilityRole="radiogroup" style={styles.options}>
                {STOCK_SORTS.map((sort) => (
                    <SettingsRow
                        key={sort}
                        label={t(SORT_LABELS[sort])}
                        selected={sort === value}
                        onPress={() => {
                            onChange(sort);
                            onClose();
                        }}
                    />
                ))}
            </View>
        </Sheet>
    );
}

const styles = StyleSheet.create({
    options: { marginHorizontal: -16 }
});
