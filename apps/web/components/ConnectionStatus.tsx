'use client';

import { useConnectionStatus } from '@trading/core/react';
import { cn } from '@/lib/cn';

const LABELS = {
    idle: 'Connecting',
    connecting: 'Connecting',
    live: 'Live',
    reconnecting: 'Reconnecting'
} as const;

export function ConnectionStatus() {
    const status = useConnectionStatus();
    const live = status === 'live';
    const reconnecting = status === 'reconnecting';

    return (
        <span
            role="status"
            className={cn(
                'inline-flex h-7 items-center gap-2 rounded-full px-2.5 text-[14px] leading-5 font-medium text-text-weak',
                { 'bg-warning-subtle text-warning': reconnecting }
            )}
        >
            <span
                aria-hidden="true"
                className={cn('size-2 rounded-full bg-stale', {
                    'animate-live bg-live': live,
                    'bg-warning': reconnecting
                })}
            />
            {LABELS[status]}
        </span>
    );
}
