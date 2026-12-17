import { themeStyleSheet } from '@trading/tokens';
import { createTranslator, directionOf } from '@trading/translations';
import type { Metadata, Viewport } from 'next';
import { Readex_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import { ToastViewport } from '@/components/ToastViewport';
import { TopBar } from '@/components/TopBar';
import { getLocale, getTranslator } from '@/lib/locale';
import { serverApi } from '@/lib/serverApi';
import { themeBootScript } from '@/lib/themeScript';
import './globals.css';
import { Providers } from './providers';

const readex = Readex_Pro({
    subsets: ['latin', 'arabic'],
    variable: '--font-readex',
    display: 'swap'
});

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslator();
    return {
        title: { default: 'Numo', template: '%s · Numo' },
        description: t('meta.description')
    };
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1
};

export default async function RootLayout({ children }: { children: ReactNode }) {
    const [locale, marketStatus] = await Promise.all([
        getLocale(),
        serverApi.market().catch(() => undefined)
    ]);
    const t = createTranslator(locale);

    return (
        <html
            lang={locale}
            dir={directionOf(locale)}
            className={readex.variable}
            suppressHydrationWarning
        >
            <head>
                <style dangerouslySetInnerHTML={{ __html: themeStyleSheet() }} />
                <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
            </head>
            <body className="min-h-dvh">
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
                >
                    {t('nav.skip')}
                </a>
                <Providers locale={locale} {...(marketStatus ? { marketStatus } : {})}>
                    <TopBar locale={locale} />
                    <main
                        id="main"
                        className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8"
                    >
                        {children}
                    </main>
                    <footer className="mx-auto w-full max-w-[1120px] px-4 pb-8 text-[12px] leading-4 text-text-weak sm:px-6 lg:px-8">
                        {t('disclaimer.text')}
                    </footer>
                    <ToastViewport />
                </Providers>
            </body>
        </html>
    );
}
