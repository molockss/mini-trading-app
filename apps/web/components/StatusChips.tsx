'use client';

import { cn } from '@/lib/cn';
import { ConnectionStatus } from './ConnectionStatus';
import { MarketSession } from './MarketSession';

export function StatusChips({ className }: { className?: string }) {
    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)}>
            <MarketSession />
            <ConnectionStatus />
        </div>
    );
}
