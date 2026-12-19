'use client';

import { formatCount } from '@trading/core';
import type { MarketOverview } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { listHref } from '@/lib/listPreset';
import { DiscoverSection } from './DiscoverSection';

type SectorChipsProps = Pick<MarketOverview, 'sectors'> & { className?: string };

export function SectorChips({ sectors, className }: SectorChipsProps) {
    const t = useTranslate();

    return (
        <DiscoverSection
            title={t('discover.sectors')}
            className={cn(
                'lg:col-span-full lg:row-span-full lg:grid lg:grid-cols-subgrid lg:grid-rows-subgrid lg:[&>div:first-child]:col-span-2 lg:[&>div:first-child]:mb-0',
                className
            )}
        >
            <ul className="flex flex-wrap gap-2 lg:col-span-2 lg:row-[2/-1] lg:grid lg:grid-cols-subgrid lg:grid-rows-subgrid">
                {sectors.map(({ id, count }) => (
                    <li key={id}>
                        <Link
                            href={listHref({ sector: id })}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[14px] leading-5 font-medium hover:bg-surface-sunken lg:flex lg:h-full lg:min-h-9 lg:justify-between lg:rounded-lg lg:bg-surface lg:px-3 lg:py-1.5"
                        >
                            {t(`sector.${id}`)}{' '}
                            <span dir="ltr" className="font-normal text-text-weak tabular-nums">
                                {formatCount(count)}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </DiscoverSection>
    );
}
