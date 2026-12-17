import { ApiError } from '@trading/core';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeftIcon } from '@/components/icons';
import { StockDetail } from '@/components/StockDetail';
import { getTranslator } from '@/lib/locale';
import { serverApi } from '@/lib/serverApi';

interface StockPageProps {
    params: Promise<{ symbol: string }>;
}

export async function generateMetadata({ params }: StockPageProps): Promise<Metadata> {
    const { symbol } = await params;
    return { title: symbol.toUpperCase() };
}

export default async function StockPage({ params }: StockPageProps) {
    const { symbol } = await params;
    const ticker = symbol.toUpperCase();
    const t = await getTranslator();
    const [stock, portfolio] = await Promise.all([
        serverApi.stock(ticker).catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 404) notFound();
            throw error;
        }),
        serverApi.portfolio().catch(() => undefined)
    ]);

    return (
        <>
            <Link
                href="/markets"
                className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-md text-[14px] leading-5 font-medium text-text-weak hover:text-text"
            >
                <ArrowLeftIcon width={18} height={18} className="rtl:rotate-180" />
                {t('nav.markets')}
            </Link>
            <Suspense>
                <StockDetail
                    initialStock={stock}
                    {...(portfolio ? { initialPortfolio: portfolio } : {})}
                />
            </Suspense>
        </>
    );
}
