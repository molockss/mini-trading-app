import { brand, brandMark } from '@trading/tokens';
import type { Locale } from '@trading/translations';
import { createTranslator } from '@trading/translations';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { DesktopNav } from './DesktopNav';
import { LanguageToggle } from './LanguageToggle';
import { NavLinks } from './NavLinks';
import { DesktopSearch } from './DesktopSearch';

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

export function TopBar({ locale }: { locale: Locale }) {
    const t = createTranslator(locale);
    const arabic = locale === 'ar';

    return (
        <header
            data-top-bar
            data-full-bleed
            className="sticky top-0 z-30 border-b border-border bg-surface"
        >
            <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:h-16 lg:px-8 2xl:max-w-[1440px]">
                <Link
                    href="/"
                    aria-label={t('nav.brand')}
                    className="flex items-center gap-2.5 rounded-md font-display"
                >
                    <Mark />
                    <span
                        lang={arabic ? 'ar' : 'en'}
                        className={cn('text-[20px] leading-7 font-semibold max-[359px]:hidden', {
                            'tracking-wide': !arabic
                        })}
                    >
                        {arabic ? brand.arabicName : 'NUMO'}
                    </span>
                    <span
                        lang={arabic ? 'en' : 'ar'}
                        className={cn(
                            'text-[20px] leading-7 font-medium text-text-weak max-sm:hidden',
                            {
                                'text-[16px] tracking-wide': arabic
                            }
                        )}
                    >
                        {arabic ? 'NUMO' : brand.arabicName}
                    </span>
                </Link>
                <DesktopNav />
                <div data-top-search className="mx-8 max-w-xl flex-1 max-lg:hidden">
                    <DesktopSearch />
                </div>
                <div className="flex items-center sm:gap-2">
                    <LanguageToggle locale={locale} />
                    <NavLinks />
                </div>
            </div>
        </header>
    );
}
