'use client';

import { usePathname } from 'next/navigation';
import { ListLoading } from '@/components/list/ListLoading';
import { Skeleton, StockListSkeleton } from '@/components/Skeleton';
import { STOCK_LIST_CARD } from '@/components/StockRow';
import { LIST_PATH } from '@/lib/listPreset';

export default function Loading() {
    if (usePathname().startsWith(LIST_PATH)) return <ListLoading />;
    return (
        <div className="min-h-dvh">
            <Skeleton className="mb-4 h-8 w-40" />
            <Skeleton className="mb-4 h-11 w-full lg:max-w-xl" />
            <div className={STOCK_LIST_CARD}>
                <StockListSkeleton />
            </div>
        </div>
    );
}
