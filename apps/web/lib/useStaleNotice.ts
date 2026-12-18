'use client';

import { formatClockTime } from '@trading/core';
import { useConnectionStatus, useLocale, useStaleSince, useTranslate } from '@trading/core/react';
import { useOnline } from './useOnline';

interface StaleNotice {
    time: string | null;
    reason: string;
}

export function useStale(): boolean {
    const reconnecting = useConnectionStatus() === 'reconnecting';
    return !useOnline() || reconnecting;
}

export function useStaleNotice(): StaleNotice | null {
    const stale = useStale();
    const since = useStaleSince();
    const online = useOnline();
    const locale = useLocale();
    const t = useTranslate();

    if (!stale) return null;

    return {
        time: since === null ? null : formatClockTime(since, locale),
        reason: online ? `${t('status.reconnecting')}…` : t('connection.offlineHint')
    };
}
