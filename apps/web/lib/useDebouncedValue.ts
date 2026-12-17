'use client';

import { useEffect, useState } from 'react';

export function useDebouncedValue(value: string, delayMs: number): string {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), value ? delayMs : 0);
        return () => clearTimeout(timer);
    }, [value, delayMs]);

    return debounced;
}
