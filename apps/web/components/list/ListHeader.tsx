'use client';

import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DISCOVER_PATH } from '@/lib/listPreset';
import { ArrowLeftIcon } from '../icons';
import { StatusChips } from '../StatusChips';
import { StockSearch } from '../search/StockSearch';
import { StackHeader } from '../StackHeader';

interface ListHeaderProps {
    title: string;
    count: string | undefined;
    children?: ReactNode;
}

export function ListHeader({ title, count, children }: ListHeaderProps) {
    const t = useTranslate();

    return (
        <>
            <StackHeader back={DISCOVER_PATH} title={title} />
            <header className="mb-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <Link
                        href={DISCOVER_PATH}
                        className="inline-flex min-h-11 items-center gap-2 rounded-md text-[14px] leading-5 font-medium text-text-weak hover:text-text max-sm:hidden"
                    >
                        <ArrowLeftIcon width={18} height={18} className="rtl:rotate-180" />
                        {t('nav.markets')}
                    </Link>
                    <StatusChips className="relative" />
                </div>
                <StockSearch className="mt-1 mb-4 lg:max-w-xl" />
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0">
                        <h1
                            dir="auto"
                            className="truncate font-display text-[24px] leading-8 font-semibold max-sm:sr-only"
                        >
                            {title}
                        </h1>
                        <p
                            aria-live="polite"
                            className="min-h-5 text-[13px] leading-5 text-text-weak tabular-nums"
                        >
                            {count}
                        </p>
                    </div>
                    {children}
                </div>
            </header>
        </>
    );
}
