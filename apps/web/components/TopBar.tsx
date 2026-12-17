import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

function Sprout() {
    return (
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <rect width="32" height="32" rx="10" className="fill-brand" />
            <path
                d="M7 22.5 12.5 17l3.5 3 8.5-9"
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-brand-accent"
            />
            <path
                d="M20 10.5h5v5"
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-brand-accent"
            />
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
                    <Sprout />
                    <span className="text-[20px] leading-7 font-semibold tracking-wide">NUMO</span>
                    <span
                        lang="ar"
                        dir="rtl"
                        className="text-[20px] leading-7 font-medium text-text-weak"
                    >
                        نمّو
                    </span>
                </Link>
                <ThemeToggle />
            </div>
        </header>
    );
}
