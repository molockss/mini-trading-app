import { formatCount } from '@trading/core';
import { useMarketOverview, useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { listRoute } from '@/lib/listPreset';
import { LinkRow } from '../LinkRow';

export function AllStocksRow() {
    const t = useTranslate();
    const total = useMarketOverview().data?.total;

    return (
        <LinkRow
            label={t('discover.allStocks')}
            detail={total === undefined ? undefined : formatCount(total)}
            onPress={() => router.push(listRoute())}
        />
    );
}
