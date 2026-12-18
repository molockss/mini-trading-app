'use client';

import { themeStyleSheet } from '@trading/tokens';
import { DEFAULT_LOCALE, createTranslator, directionOf, parseLocale } from '@trading/translations';
import { LOCALE_COOKIE } from '@/lib/localeCookie';
import './globals.css';

function cookieLocale() {
    if (typeof document === 'undefined') return DEFAULT_LOCALE;
    const stored = document.cookie
        .split(';')
        .map((pair) => pair.trim().split('='))
        .find(([name]) => name === LOCALE_COOKIE)?.[1];
    return parseLocale(stored) ?? DEFAULT_LOCALE;
}

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
    const locale = cookieLocale();
    const t = createTranslator(locale);

    return (
        <html lang={locale} dir={directionOf(locale)} suppressHydrationWarning>
            <head>
                <style dangerouslySetInnerHTML={{ __html: themeStyleSheet() }} />
            </head>
            <body className="flex min-h-dvh items-center justify-center px-4">
                <div
                    role="alert"
                    className="flex w-full max-w-md flex-col items-center gap-2 rounded-lg border border-border bg-surface px-4 py-12 text-center"
                >
                    <p>{t('error.prices')}</p>
                    <button
                        type="button"
                        onClick={reset}
                        className="min-h-11 rounded-md px-3 text-[14px] leading-5 font-medium text-primary"
                    >
                        {t('error.retry')}
                    </button>
                </div>
            </body>
        </html>
    );
}
