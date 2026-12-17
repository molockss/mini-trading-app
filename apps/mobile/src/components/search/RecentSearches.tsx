import { useRecentSearches, useTranslate } from '@trading/core/react';
import { useStocksBySymbol } from '@/lib/useWatchedStocks';
import { Section } from '../Section';
import { SkeletonRows } from '../States';
import { ResultRow } from './ResultRow';

export function RecentSearches({ onOpen }: { onOpen: (symbol: string) => void }) {
    const t = useTranslate();
    const { symbols, clear } = useRecentSearches();
    const { stocks } = useStocksBySymbol(symbols);
    if (symbols.length === 0) return null;

    return (
        <Section
            title={t('discover.recent')}
            actionLabel={t('discover.clearRecent')}
            onAction={() => void clear()}
        >
            {stocks ? (
                stocks.map((stock) => (
                    <ResultRow key={stock.symbol} stock={stock} onOpen={onOpen} />
                ))
            ) : (
                <SkeletonRows rows={symbols.length} />
            )}
        </Section>
    );
}
