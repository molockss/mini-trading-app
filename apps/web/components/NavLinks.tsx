'use client';

import { useTranslate } from '@trading/core/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { GearIcon } from './icons';

const SETTINGS_PATH = '/settings';
const LINKS = [
    { href: '/', label: 'nav.home' },
    { href: '/markets', label: 'nav.markets' }
] as const;

export function NavLinks() {
    const pathname = usePathname();
    const t = useTranslate();

    return (
        <nav aria-label={t('nav.main')} className="flex items-center gap-1">
            {LINKS.map(({ href, label }) => {
                const current = href === '/' ? pathname === '/' : pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                            'relative flex h-9 items-center rounded-full px-2.5 text-[14px] leading-5 font-medium text-text-weak before:absolute before:inset-x-0 before:-inset-y-1 hover:text-text max-sm:hidden sm:px-3 lg:hidden',
                            { 'bg-surface-sunken text-text': current }
                        )}
                    >
                        {t(label)}
                    </Link>
                );
            })}
            <Link
                href={SETTINGS_PATH}
                aria-label={t('settings.title')}
                aria-current={pathname === SETTINGS_PATH ? 'page' : undefined}
                className={cn(
                    'flex size-11 items-center justify-center rounded-full text-text-weak hover:bg-surface-sunken hover:text-text',
                    { 'text-text': pathname === SETTINGS_PATH }
                )}
            >
                <GearIcon />
            </Link>
        </nav>
    );
}
