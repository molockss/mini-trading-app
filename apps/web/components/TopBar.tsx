import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

export function TopBar() {
    return (
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
            <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-4 sm:px-6 lg:h-16 lg:px-8">
                <Link href="/" className="rounded-sm text-[20px] leading-7 font-semibold">
                    Ticker
                </Link>
                <ThemeToggle />
            </div>
        </header>
    );
}
