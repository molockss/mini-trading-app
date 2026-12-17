import { brand, brandMark } from '@trading/tokens';
import Link from 'next/link';
import { NavLinks } from './NavLinks';
import { ThemeToggle } from './ThemeToggle';

function Mark() {
    return (
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <rect width="32" height="32" rx="10" className="fill-brand" />
            <svg x="5" y="5" width="22" height="22" viewBox={brandMark.viewBox}>
                <path d={brandMark.bowl} className="fill-brand-foreground" />
                <path d={brandMark.dot} className="fill-brand-accent" />
            </svg>
        </svg>
    );
}

export function TopBar() {
    return (
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
            <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-4 sm:px-6 lg:h-16 lg:px-8">
                <Link
                    href="/"
                    aria-label="Numo, home"
                    className="flex items-center gap-2.5 rounded-md font-display"
                >
                    <Mark />
                    <span className="text-[20px] leading-7 font-semibold tracking-wide">NUMO</span>
                    <span
                        lang="ar"
                        dir="rtl"
                        className="text-[20px] leading-7 font-medium text-text-weak max-sm:hidden"
                    >
                        {brand.arabicName}
                    </span>
                </Link>
                <div className="flex items-center gap-1 sm:gap-3">
                    <NavLinks />
                    <ThemeToggle />
                </div>
            </div>
        </header>
    );
}
