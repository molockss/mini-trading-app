'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { useStaleNotice } from '@/lib/useStaleNotice';

export function StaleNote({ className }: { className?: string }) {
    const notice = useStaleNotice();
    const t = useTranslate();

    if (!notice) return null;

    return (
        <p className={cn('text-[14px] leading-5 font-medium text-warning', className)}>
            {notice.time && `${t('connection.asOf', { time: notice.time })} `}
            {t('connection.notLive')} {notice.reason}
        </p>
    );
}
