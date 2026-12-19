'use client';

import { formatCount } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { listHref } from '@/lib/listPreset';
import { ChevronIcon } from '../icons';

export function AllStocksLink({ total, className }: { total: number; className?: string }) {
    const t = useTranslate();

    return (
        <Link
            href={listHref()}
            className={cn(
                'flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border px-4 text-[16px] leading-6 font-medium hover:bg-surface-sunken lg:min-h-9 lg:gap-2 lg:bg-surface lg:px-3 lg:py-1.5 lg:text-[14px] lg:leading-5',
                className
            )}
        >
            <span>
                {t('discover.allStocks')}{' '}
                <span className="font-normal text-text-weak tabular-nums">
                    {'· '}
                    <span dir="ltr">{formatCount(total)}</span>
                </span>
            </span>
            <ChevronIcon
                direction="forward"
                width={18}
                height={18}
                className="shrink-0 text-text-weak rtl:rotate-180"
            />
        </Link>
    );
}
