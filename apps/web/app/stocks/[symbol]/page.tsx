import { ApiError } from '@trading/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, cache } from 'react';
import { ArrowLeftIcon } from '@/components/icons';
import { PageLoadError } from '@/components/PageLoadError';
import { StackHeader } from '@/components/StackHeader';
import { StarButton } from '@/components/StarButton';
import { StockDetail } from '@/components/StockDetail';
import { getTranslator } from '@/lib/locale';
import { serverApi } from '@/lib/serverApi';

const loadStock = cache((ticker: string) => serverApi.stock(ticker));

interface StockPageProps {
    params: Promise<{ symbol: string }>;
}

export async function generateMetadata({ params }: StockPageProps): Promise<Metadata> {
    const ticker = (await params).symbol.toUpperCase();
    const stock = await loadStock(ticker).catch(() => undefined);
    return { title: stock ? `${stock.name} (${stock.symbol})` : ticker };
}

export default async function StockPage({ params }: StockPageProps) {
    const { symbol } = await params;
    const ticker = symbol.toUpperCase();
    const t = await getTranslator();
    const [stock, portfolio] = await Promise.all([
        loadStock(ticker).catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 404) notFound();
            return undefined;
        }),
        serverApi.portfolio().catch(() => undefined)
    ]);

    return (
        <>
            <StackHeader back="/markets" title={stock?.symbol ?? ticker}>
                {stock && <StarButton symbol={stock.symbol} name={stock.name} />}
            </StackHeader>
            <Link
                href="/markets"
                className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-md text-[14px] leading-5 font-medium text-text-weak hover:text-text max-sm:hidden"
            >
                <ArrowLeftIcon width={18} height={18} className="rtl:rotate-180" />
                {t('nav.markets')}
            </Link>
            {stock ? (
                <Suspense>
                    <StockDetail
                        initialStock={stock}
                        {...(portfolio ? { initialPortfolio: portfolio } : {})}
                    />
                </Suspense>
            ) : (
                <>
                    <h1 className="sr-only">{ticker}</h1>
                    <PageLoadError message={t('detail.stockFailed')} />
                </>
            )}
        </>
    );
}
