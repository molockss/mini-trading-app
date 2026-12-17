'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const LINKS = [
    { href: '/', label: 'Home' },
    { href: '/markets', label: 'Markets' }
] as const;

export function NavLinks() {
    const pathname = usePathname();

    return (
        <nav aria-label="Main" className="flex items-center gap-1">
            {LINKS.map(({ href, label }) => {
                const current = href === '/' ? pathname === '/' : pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                            'flex h-9 items-center rounded-full px-3 text-[14px] leading-5 font-medium text-text-weak hover:text-text',
                            { 'bg-surface-sunken text-text': current }
                        )}
                    >
                        {label}
                    </Link>
                );
            })}
        </nav>
    );
}
