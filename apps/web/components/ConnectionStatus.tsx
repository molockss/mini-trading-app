'use client';

import { connectionNotice } from '@trading/core';
import { useConnectionStatus, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useOnline } from '@/lib/useOnline';

export function ConnectionStatus() {
    const notice = connectionNotice(useConnectionStatus());
    const online = useOnline();
    const t = useTranslate();

    if (online && !notice) return null;

    const reconnecting = online && notice === 'reconnecting';
    const label = online
        ? t(reconnecting ? 'status.reconnecting' : 'status.connecting')
        : t('status.offline');

    return (
        <span
            role="status"
            className={cn(
                'inline-flex h-7 items-center gap-2 rounded-full bg-surface-sunken px-2.5 text-[14px] leading-5 font-medium text-text-weak',
                { 'bg-warning-subtle text-warning': !online || reconnecting }
            )}
        >
            <span
                aria-hidden="true"
                className={cn('size-2 rounded-full bg-stale', {
                    'bg-warning': !online || reconnecting
                })}
            />
            {label}
        </span>
    );
}
