import { Skeleton, StockListSkeleton } from '@/components/Skeleton';

export default function Loading() {
    return (
        <>
            <Skeleton className="mb-6 h-72 w-full rounded-xl" />
            <Skeleton className="mb-4 h-10 w-full sm:w-70" />
            <div className="-mx-4 border-y border-border bg-surface sm:mx-0 sm:rounded-lg sm:border">
                <StockListSkeleton />
            </div>
        </>
    );
}
