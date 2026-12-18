'use client';

import { parseListPreset } from '@trading/core';
import { useSearchParams } from 'next/navigation';
import { PagedStockList } from './PagedStockList';
import { WatchlistStockList } from './WatchlistStockList';

export function StockListScreen() {
    const params = useSearchParams();
    const preset = parseListPreset({
        view: params.get('view'),
        q: params.get('q'),
        sector: params.get('sector'),
        sort: params.get('sort')
    });

    return preset.watching ? <WatchlistStockList /> : <PagedStockList preset={preset} />;
}
