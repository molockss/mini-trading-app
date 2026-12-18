'use client';

import { useSyncExternalStore } from 'react';

const MINUTE_MS = 60_000;
const CLOCK_CHECK_MS = 1_000;

function watchClock(onCheck: () => void) {
    const timer = setInterval(onCheck, CLOCK_CHECK_MS);
    return () => clearInterval(timer);
}

export function useCurrentMinute(now: () => number = Date.now): number | undefined {
    const minute = useSyncExternalStore(
        watchClock,
        () => Math.floor(now() / MINUTE_MS),
        () => undefined
    );
    return minute === undefined ? undefined : minute * MINUTE_MS;
}
