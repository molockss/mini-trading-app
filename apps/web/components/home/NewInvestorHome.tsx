'use client';

import { MAX_SUGGESTIONS, suggestedStocks } from '@trading/core';
import { useMarketOverview, useStocksBySymbol, useTranslate } from '@trading/core/react';
import { DISCOVER_PATH, listHref } from '@/lib/listPreset';
import { useInitialWatchlist } from '@/lib/useInitialWatchlist';
import { DiscoverSection } from '../discover/DiscoverSection';
import { StockListSkeleton } from '../Skeleton';
import { STOCK_LIST_CARD } from '../StockRow';
import { StockRowList } from '../StockRowList';
import { FirstStepCard } from './FirstStepCard';
import { PortfolioBalance } from './PortfolioBalance';

const FOLLOWED_ROWS = 5;

export function NewInvestorHome() {
    const t = useTranslate();
    const followed = useInitialWatchlist();
    const following = useStocksBySymbol(
        followed?.slice(0, FOLLOWED_ROWS) ?? [],
        followed !== undefined
    );
    const overview = useMarketOverview();
    const followsNothing = followed?.length === 0;
    const suggested = suggestedStocks(overview.data, followed);
    const waiting = following.waiting || overview.isPending;
    const youFollow = t('portfolio.youFollow');
    const toStart = t('discover.suggested');

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-8">
            <PortfolioBalance value={0} />
            <div className="flex min-w-0 flex-col gap-6">
                {waiting && (
                    <div className={STOCK_LIST_CARD}>
                        <StockListSkeleton rows={MAX_SUGGESTIONS} />
                    </div>
                )}
                {!waiting && following.stocks.length > 0 && (
                    <DiscoverSection
                        title={youFollow}
                        href={listHref({ watching: true })}
                        linkLabel={t('discover.seeAll')}
                    >
                        <StockRowList stocks={following.stocks} label={youFollow} />
                    </DiscoverSection>
                )}
                {!waiting && suggested.length > 0 && (
                    <DiscoverSection
                        title={toStart}
                        href={DISCOVER_PATH}
                        linkLabel={t('discover.seeAll')}
                    >
                        {followsNothing && (
                            <p className="mb-3 text-[14px] leading-5 text-text-weak">
                                {t('portfolio.starHint')}
                            </p>
                        )}
                        <StockRowList stocks={suggested} label={toStart} />
                    </DiscoverSection>
                )}
                {!waiting && suggested.length === 0 && followsNothing && <FirstStepCard />}
            </div>
        </div>
    );
}
