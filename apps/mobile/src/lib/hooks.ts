import { useEffect, useState } from 'react';

const MINUTE_MS = 60_000;

export function useDebounced<T>(value: T, delayMs: number): T {
    const [settled, setSettled] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setSettled(value), delayMs);
        return () => clearTimeout(timer);
    }, [value, delayMs]);

    return settled;
}

export function useMinuteClock(): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const waitForNextMinute = () => {
            timer = setTimeout(
                () => {
                    setNow(Date.now());
                    waitForNextMinute();
                },
                MINUTE_MS - (Date.now() % MINUTE_MS)
            );
        };
        waitForNextMinute();
        return () => clearTimeout(timer);
    }, []);

    return now;
}

export function useRefresh(refetch: () => Promise<unknown>) {
    const [refreshing, setRefreshing] = useState(false);

    function onRefresh() {
        setRefreshing(true);
        void refetch().finally(() => setRefreshing(false));
    }

    return { refreshing, onRefresh };
}
