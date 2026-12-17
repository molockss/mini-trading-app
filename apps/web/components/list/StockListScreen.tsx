'use client';

import { useSearchParams } from 'next/navigation';
import { parseListPreset } from '@/lib/listPreset';
import { PagedStockList } from './PagedStockList';
import { WatchlistStockList } from './WatchlistStockList';

export function StockListScreen() {
    const preset = parseListPreset(useSearchParams());

    return preset.watching ? <WatchlistStockList /> : <PagedStockList preset={preset} />;
}
