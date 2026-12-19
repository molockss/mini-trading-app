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
            <Skeleton className="mb-2 h-5 w-32" />
            <Skeleton className="mb-4 h-12 w-56" />
            <Skeleton className="mb-6 h-40 w-full rounded-md lg:h-56" />
            <div className={STOCK_LIST_CARD}>
                <StockListSkeleton rows={5} />
            </div>
        </div>
    );
}
