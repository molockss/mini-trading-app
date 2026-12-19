'use client';

import { parseListPreset } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/cn';
import { currentTab } from '@/lib/currentTab';
import { DISCOVER_PATH, listHref } from '@/lib/listPreset';

function Links({ watching }: { watching: boolean }) {
    const t = useTranslate();
    const tab = currentTab(usePathname(), watching);
    const links = [
        { id: 'home', href: '/', label: t('nav.home') },
        { id: 'markets', href: DISCOVER_PATH, label: t('nav.markets') },
        { id: 'watchlist', href: listHref({ watching: true }), label: t('nav.watchlist') }
    ] as const;

    return (
        <nav aria-label={t('nav.sections')} className="ms-8 flex items-center gap-1 max-lg:hidden">
            {links.map(({ id, href, label }) => (
                <Link
                    key={id}
                    href={href}
                    aria-current={tab === id ? 'page' : undefined}
                    className={cn(
                        'flex h-9 items-center rounded-full px-3 text-[14px] leading-5 font-medium text-text-weak hover:text-text',
                        { 'bg-surface-sunken text-text': tab === id }
                    )}
                >
                    {label}
                </Link>
            ))}
        </nav>
    );
}

function LinksFromUrl() {
    const { watching } = parseListPreset(Object.fromEntries(useSearchParams()));
    return <Links watching={watching} />;
}

export function DesktopNav() {
    return (
        <Suspense fallback={<Links watching={false} />}>
            <LinksFromUrl />
        </Suspense>
    );
}
