import { colors, themeStyleSheet } from '@trading/tokens';
import { createTranslator, directionOf } from '@trading/translations';
import type { Metadata, Viewport } from 'next';
import { Readex_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import { ToastViewport } from '@/components/ToastViewport';
import { StaleStrip } from '@/components/StaleStrip';
import { TabBar } from '@/components/TabBar';
import { TopBar } from '@/components/TopBar';
import { WebVitals } from '@/components/WebVitals';
import { getLocale, getTranslator } from '@/lib/locale';
import { serverApi } from '@/lib/serverApi';
import './globals.css';
import { Providers } from './providers';

const MARKET_STATUS_TIMEOUT_MS = 800;

const readex = Readex_Pro({
    subsets: ['latin', 'arabic'],
    variable: '--font-readex',
    display: 'swap'
});

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslator();
    const description = t('meta.description');
    return {
        title: { default: 'Numo', template: '%s · Numo' },
        description,
        openGraph: { type: 'website', siteName: 'Numo', title: 'Numo', description }
    };
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: colors.light.background },
        { media: '(prefers-color-scheme: dark)', color: colors.dark.background }
    ]
};

export default async function RootLayout({ children }: { children: ReactNode }) {
    const [locale, marketStatus] = await Promise.all([
        getLocale(),
        serverApi.market(AbortSignal.timeout(MARKET_STATUS_TIMEOUT_MS)).catch(() => undefined)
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
            </head>
            <body className="min-h-dvh max-sm:pb-[calc(3rem+1px+env(safe-area-inset-bottom))]">
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
                >
                    {t('nav.skip')}
                </a>
                <Providers locale={locale} {...(marketStatus ? { marketStatus } : {})}>
                    <TopBar locale={locale} />
                    <StaleStrip />
                    <main
                        id="main"
                        className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 2xl:max-w-[1440px]"
                    >
                        {children}
                    </main>
                    <footer className="mx-auto w-full max-w-[1280px] px-4 pb-8 text-[12px] leading-4 text-text-weak sm:px-6 lg:px-8 2xl:max-w-[1440px]">
                        {t('disclaimer.text')}
                    </footer>
                    <TabBar />
                    <ToastViewport />
                    <WebVitals />
                </Providers>
            </body>
        </html>
    );
}
