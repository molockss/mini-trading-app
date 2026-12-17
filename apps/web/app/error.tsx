'use client';

import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { ErrorState } from '@/components/ErrorState';

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
    const router = useRouter();

    const retry = () =>
        startTransition(() => {
            router.refresh();
            reset();
        });

    return (
        <div className="rounded-lg border border-border bg-surface">
            <ErrorState message="We couldn't load prices." onRetry={retry} />
        </div>
    );
}
