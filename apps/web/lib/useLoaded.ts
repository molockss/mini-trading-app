'use client';

import { useEffect, useState } from 'react';

type Loaded<T> = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; value: T };

export function useLoaded<T>(load: () => Promise<T>): { loaded: Loaded<T>; retry: () => void } {
    const [loaded, setLoaded] = useState<Loaded<T>>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let current = true;
        load().then(
            (value) => current && setLoaded({ status: 'ready', value }),
            () => current && setLoaded({ status: 'failed' })
        );
        return () => {
            current = false;
        };
    }, [load, attempt]);

    const retry = () => {
        setLoaded({ status: 'loading' });
        setAttempt((count) => count + 1);
    };

    return { loaded, retry };
}
