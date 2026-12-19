import { Skeleton, StackHeaderSkeleton, StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD } from '../StockRow';

export function ListLoading() {
    return (
        <div className="min-h-dvh">
            <StackHeaderSkeleton />
            <Skeleton className="mb-4 h-8 w-40 max-sm:hidden" />
            <Skeleton className="mb-4 h-11 w-full lg:max-w-xl" />
            <div className={STOCK_LIST_CARD}>
                <StockListSkeleton />
            </div>
        </div>
    );
}
