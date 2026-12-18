'use client';

import type { MarketOverview, StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { MessageKey } from '@trading/translations';
import { useState } from 'react';
import { listHref } from '@/lib/listPreset';
import { useMarketSession } from '@/lib/useMarketSession';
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

type TopMoversProps = Pick<MarketOverview, Ranking>;

export function TopMovers(overview: TopMoversProps) {
    const t = useTranslate();
    const [ranking, setRanking] = useState<Ranking>('gainers');
    const closed = useMarketSession()?.status === 'closed';
    const { label, empty, emptyAtClose, sort } = RANKINGS[ranking];
    const stocks = overview[ranking];

    return (
        <DiscoverSection
            title={t('discover.topMovers')}
            href={listHref({ sort })}
            controls={
                <SegmentedTabs
                    label={t('discover.topMovers')}
                    value={ranking}
                    onChange={setRanking}
                    options={ORDER.map((value) => ({ value, label: t(RANKINGS[value].label) }))}
                    className="w-full sm:w-auto"
                />
            }
        >
            {stocks.length > 0 ? (
                <StockRowList stocks={stocks} label={t(label)} />
            ) : (
                <p className={`${STOCK_LIST_CARD} px-4 py-12 text-center text-text-weak`}>
                    {t(closed ? emptyAtClose : empty)}
                </p>
            )}
        </DiscoverSection>
    );
}
