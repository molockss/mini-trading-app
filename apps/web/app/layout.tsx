import { themeStyleSheet } from '@trading/tokens';
import type { Metadata, Viewport } from 'next';
import { Readex_Pro } from 'next/font/google';
import type { ReactNode } from 'react';
import { ToastViewport } from '@/components/ToastViewport';
import { TopBar } from '@/components/TopBar';
import { themeBootScript } from '@/lib/themeScript';
import './globals.css';
import { Providers } from './providers';

const readex = Readex_Pro({
    subsets: ['latin', 'arabic'],
    variable: '--font-readex',
    display: 'swap'
});

export const metadata: Metadata = {
    title: { default: 'Numo', template: '%s · Numo' },
    description: 'Wealth grows here. Live stock prices, charts and a watchlist.'
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en" className={readex.variable} suppressHydrationWarning>
            <head>
                <style dangerouslySetInnerHTML={{ __html: themeStyleSheet() }} />
                <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
            </head>
            <body className="min-h-dvh">
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
                >
                    Skip to content
                </a>
                <Providers>
                    <TopBar />
                    <main
                        id="main"
                        className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8"
                    >
                        {children}
                    </main>
                    <ToastViewport />
                </Providers>
            </body>
        </html>
    );
}
