'use client';

import { useTranslate } from '@trading/core/react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { ErrorState } from './ErrorState';

export function PageLoadError({ reset }: { reset?: () => void }) {
    const router = useRouter();
    const t = useTranslate();
    const [retrying, startTransition] = useTransition();

    const retry = () =>
        startTransition(() => {
            router.refresh();
            reset?.();
        });

    return (
        <div className="rounded-lg border border-border bg-surface">
            <ErrorState message={t('error.prices')} onRetry={retry} retrying={retrying} />
        </div>
    );
}
