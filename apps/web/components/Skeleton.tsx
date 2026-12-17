import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn('block animate-skeleton rounded-sm bg-skeleton', className)}
        />
    );
}

export function StockListSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading stocks">
            {Array.from({ length: 8 }, (_, index) => (
                <div
                    key={index}
                    className="flex h-16 items-center gap-3 border-b border-border px-4 last:border-b-0"
                >
                    <Skeleton className="size-10 rounded-md" />
                    <div className="flex flex-1 flex-col gap-2">
                        <Skeleton className="h-4 w-30" />
                        <Skeleton className="h-3 w-14" />
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-3 w-10" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function ChartSkeleton({ className }: { className?: string }) {
    return <Skeleton className={cn('h-60 w-full rounded-md lg:h-80', className)} />;
}
