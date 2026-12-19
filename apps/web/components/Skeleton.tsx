'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn('block animate-skeleton rounded-sm bg-skeleton', className)}
        />
    );
}

export function StockListSkeleton({ rows = 8, more }: { rows?: number; more?: boolean }) {
    const label = useTranslate()(more ? 'list.loadingMore' : 'list.loading');

    return (
        <div aria-busy="true" aria-label={label} className={cn({ 'border-t border-border': more })}>
            {Array.from({ length: rows }, (_, index) => (
                <div
                    key={index}
                    className="flex h-16 items-center gap-3 border-b border-border px-4 last:border-b-0 lg:h-14"
                >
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

export function ChartSkeleton() {
    return <Skeleton className="h-60 w-full rounded-md lg:h-80" />;
}

export function StackHeaderSkeleton() {
    return (
        <div
            data-stack-header
            aria-hidden="true"
            className="sticky top-0 z-30 -mx-4 -mt-6 mb-4 flex h-14 items-center justify-center border-b border-border bg-surface sm:hidden"
        >
            <Skeleton className="h-5 w-24" />
        </div>
    );
}
