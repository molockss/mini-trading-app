'use client';

import type { StockSort } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { MouseEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ChevronIcon, InfoIcon } from '../icons';
import { Popover } from '../Popover';
import { STOCK_TABLE_COLUMNS } from '../StockRow';

export interface TableSort {
    value: StockSort;
    onChange: (sort: StockSort) => void;
}

type SortColumn = 'change' | 'marketCap' | 'volume';
type SortOrder = 'highFirst' | 'lowFirst';

const ORDER_LABELS = {
    highFirst: 'list.sortedHighFirst',
    lowFirst: 'list.sortedLowFirst'
} as const;

function columnOrder(column: SortColumn, sort: StockSort): SortOrder | undefined {
    if (column === 'change' && sort === 'gain') return 'highFirst';
    if (column === 'change' && sort === 'drop') return 'lowFirst';
    if (column === 'marketCap' && sort === 'marketCap') return 'highFirst';
    if (column === 'volume' && sort === 'active') return 'highFirst';
    return undefined;
}

function nextSort(column: SortColumn, sort: StockSort): StockSort {
    if (column === 'change') return sort === 'gain' ? 'drop' : 'gain';
    return column === 'marketCap' ? 'marketCap' : 'active';
}

interface SortButtonProps {
    column: SortColumn;
    label: string;
    sort: TableSort;
}

function SortButton({ column, label, sort }: SortButtonProps) {
    const t = useTranslate();
    const order = columnOrder(column, sort.value);
    const choose = (event: MouseEvent<HTMLButtonElement>) => {
        const next = nextSort(column, sort.value);
        const table = event.currentTarget.closest('section');
        if (next !== sort.value && table && table.getBoundingClientRect().top < 0) {
            table.scrollIntoView({ block: 'start' });
        }
        sort.onChange(next);
    };

    return (
        <button
            type="button"
            aria-label={order ? t(ORDER_LABELS[order], { column: label }) : undefined}
            onClick={choose}
            className={cn(
                'group inline-flex min-h-10 items-center gap-1 rounded-sm whitespace-nowrap hover:text-text',
                { 'font-medium text-text': order }
            )}
        >
            <ChevronIcon
                direction="down"
                width={14}
                height={14}
                className={cn('shrink-0', {
                    'opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60': !order,
                    'rotate-180': order === 'lowFirst'
                })}
            />
            {label}
        </button>
    );
}

interface ExplainedHeaderProps {
    term: 'marketCap' | 'volume';
    children: ReactNode;
}

function ExplainedHeader({ term, children }: ExplainedHeaderProps) {
    const t = useTranslate();
    const title = t('explain.about', { term: t(`explain.term.${term}`) });

    return (
        <div className="flex items-center gap-1 justify-self-end">
            {children}
            <Popover
                label={
                    <>
                        <InfoIcon width={14} height={14} />
                        <span className="sr-only">{title}</span>
                    </>
                }
                title={title}
                dismissLabel={t('explain.gotIt')}
                className="relative flex"
                buttonClassName="relative inline-flex rounded-sm text-text-weak after:absolute after:-inset-2 hover:text-text"
                panelClassName="end-0 w-64"
            >
                <p className="mt-1 text-text-weak">{t(`explain.${term}`)}</p>
            </Popover>
        </div>
    );
}

export function StockTableHeader({ sort }: { sort: TableSort | undefined }) {
    const t = useTranslate();
    const column = (name: SortColumn, label: string) =>
        sort ? (
            <SortButton column={name} label={label} sort={sort} />
        ) : (
            <span aria-hidden="true" className="whitespace-nowrap">
                {label}
            </span>
        );

    return (
        <div
            className={`${STOCK_TABLE_COLUMNS} hidden h-10 border-b border-border text-[12px] leading-4 text-text-weak lg:sticky lg:top-16 lg:z-20 lg:grid lg:rounded-t-lg lg:bg-surface`}
        >
            <span aria-hidden="true">{t('list.name')}</span>
            <span aria-hidden="true" className="justify-self-end">
                {t('list.pastDay')}
            </span>
            <span aria-hidden="true" className="justify-self-end">
                {t('list.price')}
            </span>
            <div className="justify-self-end">{column('change', t('list.change'))}</div>
            <ExplainedHeader term="marketCap">
                {column('marketCap', t('detail.marketCap'))}
            </ExplainedHeader>
            <ExplainedHeader term="volume">{column('volume', t('detail.volume'))}</ExplainedHeader>
            <span />
        </div>
    );
}
