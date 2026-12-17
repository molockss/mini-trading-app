'use client';

import type { MarketOverview, StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { MessageKey } from '@trading/translations';
import { useState } from 'react';
import { listHref } from '@/lib/listPreset';
import { SegmentedTabs } from '../SegmentedTabs';
import { STOCK_LIST_CARD } from '../StockRow';
import { StockRowList } from '../StockRowList';
import { DiscoverSection } from './DiscoverSection';

type Ranking = 'gainers' | 'losers' | 'mostActive';

const RANKINGS: Record<Ranking, { label: MessageKey; empty: MessageKey; sort: StockSort }> = {
    gainers: { label: 'discover.gainers', empty: 'discover.noGainers', sort: 'gain' },
    losers: { label: 'discover.losers', empty: 'discover.noLosers', sort: 'drop' },
    mostActive: { label: 'discover.mostActive', empty: 'list.none', sort: 'active' }
};
const ORDER: readonly Ranking[] = ['gainers', 'losers', 'mostActive'];

type TopMoversProps = Pick<MarketOverview, Ranking>;

export function TopMovers(overview: TopMoversProps) {
    const t = useTranslate();
    const [ranking, setRanking] = useState<Ranking>('gainers');
    const { label, empty, sort } = RANKINGS[ranking];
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
                    {t(empty)}
                </p>
            )}
        </DiscoverSection>
    );
}
