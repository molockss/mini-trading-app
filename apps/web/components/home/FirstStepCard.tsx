'use client';

import { useTranslate } from '@trading/core/react';
import { DISCOVER_PATH } from '@/lib/listPreset';
import { EmptyState } from '../EmptyState';
import { StarIcon } from '../icons';
import { STOCK_LIST_CARD } from '../StockRow';

export function FirstStepCard() {
    const t = useTranslate();

    return (
        <section className={STOCK_LIST_CARD}>
            <EmptyState
                icon={<StarIcon />}
                title={t('portfolio.firstStepTitle')}
                description={t('portfolio.firstStepBody')}
                actionLabel={t('portfolio.firstStepAction')}
                action={DISCOVER_PATH}
            />
        </section>
    );
}
