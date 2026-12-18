'use client';

import { cn } from '@/lib/cn';
import { MarketSession } from './MarketSession';

export function StatusChips({ className }: { className?: string }) {
    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)}>
            <MarketSession />
        </div>
    );
}
