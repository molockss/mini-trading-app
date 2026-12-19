'use client';

import { useTranslate } from '@trading/core/react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronBackIcon } from './icons';

interface StackHeaderProps {
    back: Route;
    title: string;
    children?: ReactNode;
}

export function StackHeader({ back, title, children }: StackHeaderProps) {
    const t = useTranslate();

    return (
        <div
            data-stack-header
            className="sticky top-0 z-30 -mx-4 -mt-6 mb-4 flex h-14 items-center border-b border-border bg-surface px-1 sm:hidden"
        >
            <Link
                href={back}
                aria-label={t('nav.back')}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-text focus-visible:-outline-offset-2"
            >
                <ChevronBackIcon className="rtl:rotate-180" />
            </Link>
            <p
                dir="auto"
                aria-hidden="true"
                className="min-w-0 flex-1 truncate text-center font-display text-[17px] leading-6 font-semibold"
            >
                {title}
            </p>
            <div className="flex size-11 shrink-0 items-center justify-center">{children}</div>
        </div>
    );
}
