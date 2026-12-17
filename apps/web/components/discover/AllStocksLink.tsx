'use client';

import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { formatCount } from '@/lib/formatCount';
import { listHref } from '@/lib/listPreset';
import { ChevronIcon } from '../icons';

export function AllStocksLink({ total }: { total: number }) {
    const t = useTranslate();

    return (
        <Link
            href={listHref()}
            className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border px-4 text-[16px] leading-6 font-medium hover:bg-surface-sunken"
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
