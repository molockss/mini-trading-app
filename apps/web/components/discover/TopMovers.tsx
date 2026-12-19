'use client';

import type { MarketOverview, StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { MessageKey } from '@trading/translations';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { listHref } from '@/lib/listPreset';
import { useDesktop } from '@/lib/useDesktop';
import { useMarketSession } from '@/lib/useMarketSession';
import { ChevronIcon } from '../icons';
import { SegmentedTabs } from '../SegmentedTabs';
import { STOCK_LIST_CARD } from '../StockRow';
import { StockRowList } from '../StockRowList';
import { DiscoverSection } from './DiscoverSection';

type Ranking = 'gainers' | 'losers' | 'mostActive';

interface RankingCopy {
    label: MessageKey;
    empty: MessageKey;
    emptyAtClose: MessageKey;
    sort: StockSort;
}

const RANKINGS: Record<Ranking, RankingCopy> = {
    gainers: {
        label: 'discover.gainers',
        empty: 'discover.noGainers',
        emptyAtClose: 'discover.gainersAtClose',
        sort: 'gain'
    },
    losers: {
        label: 'discover.losers',
        empty: 'discover.noLosers',
        emptyAtClose: 'discover.losersAtClose',
        sort: 'drop'
    },
    mostActive: {
        label: 'discover.mostActive',
        empty: 'list.none',
        emptyAtClose: 'list.none',
        sort: 'active'
    }
};
const ORDER: readonly Ranking[] = ['gainers', 'losers', 'mostActive'];

const COLUMN_ROWS =
    'lg:[--stock-row-height:4rem] lg:[&>li]:grid-cols-[minmax(0,1fr)_auto_auto] lg:[&>li]:gap-3 lg:[&>li>div:nth-child(3)]:flex lg:[&>li>div:nth-child(3)]:gap-1 lg:[&>li>svg]:hidden';

type TopMoversProps = Pick<MarketOverview, Ranking> & { className?: string };

export function TopMovers({ className, ...overview }: TopMoversProps) {
    const t = useTranslate();
    const [ranking, setRanking] = useState<Ranking>('gainers');
    const closed = useMarketSession()?.status === 'closed';
    const desktop = useDesktop();

    return (
        <DiscoverSection
            title={t('discover.topMovers')}
            href={listHref({ sort: RANKINGS[ranking].sort })}
            className={className}
            controls={
                <SegmentedTabs
                    label={t('discover.topMovers')}
                    value={ranking}
                    onChange={setRanking}
                    options={ORDER.map((value) => ({ value, label: t(RANKINGS[value].label) }))}
                    className="w-full sm:w-auto lg:hidden"
                />
            }
        >
            <div className="max-lg:contents lg:grid lg:grid-cols-3 lg:gap-6">
                {ORDER.map((value) => {
                    const { label, empty, emptyAtClose, sort } = RANKINGS[value];
                    const stocks = overview[value];
                    if (value !== ranking && !desktop) return null;

                    return (
                        <div
                            key={value}
                            className={cn('lg:flex lg:min-w-0 lg:flex-col', {
                                'max-lg:contents': value === ranking,
                                'max-lg:hidden': value !== ranking
                            })}
                        >
                            <h3 className="mb-1 font-display text-[16px] leading-6 font-semibold max-lg:hidden">
                                <Link
                                    href={listHref({ sort })}
                                    className="inline-flex min-h-11 items-center gap-1 rounded-md hover:text-primary"
                                >
                                    {t(label)}
                                    <ChevronIcon
                                        direction="forward"
                                        width={16}
                                        height={16}
                                        className="text-text-weak rtl:rotate-180"
                                    />
                                </Link>
                            </h3>
                            {stocks.length > 0 ? (
                                <StockRowList
                                    stocks={stocks}
                                    label={t(label)}
                                    className={COLUMN_ROWS}
                                />
                            ) : (
                                <p
                                    className={`${STOCK_LIST_CARD} px-4 py-12 text-center text-text-weak lg:flex lg:flex-1 lg:items-center lg:justify-center`}
                                >
                                    {t(closed ? emptyAtClose : empty)}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </DiscoverSection>
    );
}
