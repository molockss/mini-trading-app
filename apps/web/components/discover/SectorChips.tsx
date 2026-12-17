'use client';

import type { MarketOverview } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { formatCount } from '@/lib/formatCount';
import { listHref } from '@/lib/listPreset';
import { DiscoverSection } from './DiscoverSection';

export function SectorChips({ sectors }: Pick<MarketOverview, 'sectors'>) {
    const t = useTranslate();

    return (
        <DiscoverSection title={t('discover.sectors')}>
            <ul className="flex flex-wrap gap-2">
                {sectors.map(({ id, count }) => (
                    <li key={id}>
                        <Link
                            href={listHref({ sector: id })}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[14px] leading-5 font-medium hover:bg-surface-sunken"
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
