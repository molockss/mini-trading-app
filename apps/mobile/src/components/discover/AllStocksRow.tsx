import { useTranslate } from '@trading/core/react';
import { router } from 'expo-router';
import { formatCount } from '@/lib/listLabels';
import { listRoute } from '@/lib/listPreset';
import { useMarketOverview } from '@/lib/useMarketOverview';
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
