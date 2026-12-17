'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { AlertIcon } from './icons';

interface ErrorStateProps {
    message: string;
    onRetry: () => void;
    retrying?: boolean;
    className?: string;
}

export function ErrorState({ message, onRetry, retrying, className }: ErrorStateProps) {
    const t = useTranslate();

    return (
        <div
            role="alert"
            className={cn(
                'flex flex-col items-center justify-center gap-2 px-4 py-12 text-center',
                className
            )}
        >
            <AlertIcon className="text-text-weak" />
            <p>{message}</p>
            <button
                type="button"
                onClick={onRetry}
                disabled={retrying}
                className="min-h-11 rounded-md px-3 text-[14px] leading-5 font-medium text-primary disabled:text-text-disabled"
            >
                {t(retrying ? 'error.retrying' : 'error.retry')}
            </button>
        </div>
    );
}
