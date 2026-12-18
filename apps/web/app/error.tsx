'use client';

import { useEffect } from 'react';
import { PageLoadError } from '@/components/PageLoadError';

interface RouteErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
}

export default function RouteError({ error, reset }: RouteErrorProps) {
    useEffect(() => {
        console.error(`Route failed to render (digest ${error.digest ?? 'none'})`, error);
    }, [error]);

    return <PageLoadError reset={reset} />;
}
