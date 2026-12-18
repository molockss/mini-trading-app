import type { ConnectionStatus } from '@trading/core';
import { formatClockTime } from '@trading/core';
import { useConnectionStatus, useStaleSince } from '@trading/core/react';
import type { Locale, Translate } from '@trading/translations';
import { useEffect, useState } from 'react';

const BACK_LIVE_MS = 1000;

export type StaleBanner = { kind: 'paused'; since: number | null } | { kind: 'back' } | null;

export function useIsStale(): boolean {
    return useConnectionStatus() === 'reconnecting';
}

export function useStaleBanner(): StaleBanner {
    const since = useStaleSince();
    const stale = useIsStale();
    const [wasStale, setWasStale] = useState(stale);
    const [back, setBack] = useState(false);

    if (wasStale !== stale) {
        setWasStale(stale);
        setBack(!stale);
    }

    useEffect(() => {
        if (!back) return;
        const timer = setTimeout(() => setBack(false), BACK_LIVE_MS);
        return () => clearTimeout(timer);
    }, [back]);

    if (stale) return { kind: 'paused', since };
    return back ? { kind: 'back' } : null;
}

export function staleReason(status: ConnectionStatus, t: Translate): string {
    return status === 'reconnecting'
        ? `${t('status.reconnecting')}\u2026`
        : t('connection.offlineHint');
}

export function pausedTitle(since: number, locale: Locale, t: Translate): string {
    return t('connection.pausedAt', { time: formatClockTime(since, locale) });
}

export function staleNote(
    since: number | null,
    status: ConnectionStatus,
    locale: Locale,
    t: Translate
): string {
    const notLive = `${t('connection.notLive')} ${staleReason(status, t)}`;
    if (since === null) return notLive;
    return `${t('connection.asOf', { time: formatClockTime(since, locale) })} ${notLive}`;
}
