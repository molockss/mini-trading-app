'use client';

import { useTranslate } from '@trading/core/react';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';
import { ErrorState } from '@/components/ErrorState';

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
    const router = useRouter();
    const t = useTranslate();

    const retry = () =>
        startTransition(() => {
            router.refresh();
            reset();
        });

    return (
        <div className="rounded-lg border border-border bg-surface">
            <ErrorState message={t('error.prices')} onRetry={retry} />
        </div>
    );
}
