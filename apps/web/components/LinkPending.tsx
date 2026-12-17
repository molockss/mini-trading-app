'use client';

import { useLinkStatus } from 'next/link';

export function LinkPending() {
    const { pending } = useLinkStatus();
    if (!pending) return null;
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 animate-skeleton bg-primary"
        />
    );
}
