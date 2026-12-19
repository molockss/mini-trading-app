'use client';

import { parseListPreset } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { cn } from '@/lib/cn';
import { DISCOVER_PATH, listHref } from '@/lib/listPreset';
import { HomeIcon, MarketsIcon, StarIcon } from './icons';

type Tab = 'home' | 'markets' | 'watchlist';

function currentTab(pathname: string, watching: boolean): Tab | null {
    if (pathname === '/') return 'home';
    if (pathname.startsWith(DISCOVER_PATH)) return watching ? 'watchlist' : 'markets';
    return null;
}

function TabLink({
    href,
    label,
    current,
    icon
}: {
    href: Route;
    label: string;
    current: boolean;
    icon: ReactNode;
}) {
    return (
        <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
                'flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[12px] leading-4 text-text-weak focus-visible:-outline-offset-2',
                { 'text-primary': current }
            )}
        >
            {icon}
            {label}
        </Link>
    );
}

function Tabs({ watching }: { watching: boolean }) {
    const t = useTranslate();
    const tab = currentTab(usePathname(), watching);

    return (
        <nav
            aria-label={t('nav.sections')}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
        >
            <div className="flex">
                <TabLink
                    href="/"
                    label={t('nav.home')}
                    current={tab === 'home'}
                    icon={<HomeIcon />}
                />
                <TabLink
                    href={DISCOVER_PATH}
                    label={t('nav.markets')}
                    current={tab === 'markets'}
                    icon={<MarketsIcon />}
                />
                <TabLink
                    href={listHref({ watching: true })}
                    label={t('nav.watchlist')}
                    current={tab === 'watchlist'}
                    icon={<StarIcon filled={tab === 'watchlist'} />}
                />
            </div>
        </nav>
    );
}

function TabsFromUrl() {
    const { watching } = parseListPreset(Object.fromEntries(useSearchParams()));
    return <Tabs watching={watching} />;
}

export function TabBar() {
    return (
        <Suspense fallback={<Tabs watching={false} />}>
            <TabsFromUrl />
        </Suspense>
    );
}
