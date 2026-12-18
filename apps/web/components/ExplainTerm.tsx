'use client';

import { useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { InfoIcon } from './icons';
import { Popover } from './Popover';

export type ExplainedTerm = 'previousClose' | 'marketCap' | 'volume' | 'dayRange' | 'yearRange';

interface ExplainTermProps {
    term: ExplainedTerm;
    label: string;
    className?: string;
    panelClassName?: string;
}

export function ExplainTerm({ term, label, className, panelClassName }: ExplainTermProps) {
    const t = useTranslate();

    return (
        <Popover
            label={
                <>
                    {label}
                    <InfoIcon width={14} height={14} />
                </>
            }
            title={t('explain.about', { term: t(`explain.term.${term}`) })}
            dismissLabel={t('explain.gotIt')}
            className={className}
            buttonClassName="relative inline-flex items-center gap-1 rounded-sm text-[12px] leading-4 text-text-weak after:absolute after:-inset-x-2 after:-inset-y-3.5 hover:text-text"
            panelClassName={cn('w-64 max-w-[calc(100vw-2rem)]', panelClassName)}
        >
            <p className="mt-1 text-text-weak">{t(`explain.${term}`)}</p>
        </Popover>
    );
}
