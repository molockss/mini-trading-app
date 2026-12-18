import { SORT_LABELS } from '@trading/core';
import type { StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { listCountLabel } from '@/lib/listLabels';
import { tabular, type, useTextStart, useTheme } from '@/lib/theme';
import { ChevronDownIcon } from '../icons';
import { SortSheet } from '../SortSheet';
import { Text } from '../Text';

interface ListToolbarProps {
    total: number | undefined;
    sort?: StockSort | undefined;
    onSort?: (next: StockSort) => void;
}

export function ListToolbar({ total, sort, onSort }: ListToolbarProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const [sheetOpen, setSheetOpen] = useState(false);

    return (
        <View style={styles.toolbar}>
            <Text
                style={[
                    type('caption'),
                    tabular,
                    styles.count,
                    textStart,
                    { color: palette.textWeak }
                ]}
            >
                {total === undefined ? ' ' : listCountLabel(total, undefined, t)}
            </Text>
            {sort && onSort && (
                <>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${t('discover.sort')}, ${t(SORT_LABELS[sort])}`}
                        onPress={() => setSheetOpen(true)}
                        style={({ pressed }) => [styles.sort, { opacity: pressed ? 0.6 : 1 }]}
                    >
                        <Text style={[type('label'), { color: palette.text }]}>
                            {t(SORT_LABELS[sort])}
                        </Text>
                        <ChevronDownIcon color={palette.textWeak} />
                    </Pressable>
                    <SortSheet
                        value={sort}
                        visible={sheetOpen}
                        onChange={onSort}
                        onClose={() => setSheetOpen(false)}
                    />
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        paddingStart: 16,
        paddingEnd: 4
    },
    count: { flex: 1 },
    sort: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 44,
        paddingHorizontal: 12
    }
});
