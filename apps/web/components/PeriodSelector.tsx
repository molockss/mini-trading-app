'use client';

import type { Period } from '@trading/core';
import { PERIODS } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { directionOf } from '@trading/translations';
import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import { cn } from '@/lib/cn';

interface PeriodSelectorProps {
    value: Period;
    onChange: (period: Period) => void;
    className?: string;
}

export function PeriodSelector({ value, onChange, className }: PeriodSelectorProps) {
    const group = useRef<HTMLDivElement>(null);
    const t = useTranslate();
    const forward = directionOf(useLocale()) === 'rtl' ? -1 : 1;

    const onKeyDown = (event: KeyboardEvent) => {
        const offset = { ArrowRight: forward, ArrowDown: 1, ArrowLeft: -forward, ArrowUp: -1 }[
            event.key
        ];
        if (!offset) return;
        event.preventDefault();
        const index = (PERIODS.indexOf(value) + offset + PERIODS.length) % PERIODS.length;
        const next = PERIODS[index]!;
        onChange(next);
        group.current?.querySelector<HTMLButtonElement>(`[data-period="${next}"]`)?.focus();
    };

    return (
        <div
            ref={group}
            role="radiogroup"
            aria-label={t('detail.chartPeriod')}
            onKeyDown={onKeyDown}
            className={cn('flex gap-0.5 min-[360px]:gap-1', className)}
        >
            {PERIODS.map((period) => {
                const selected = period === value;
                return (
                    <button
                        key={period}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={t(`period.${period}.change`)}
                        data-period={period}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(period)}
                        className={cn(
                            'relative h-9 min-w-9 flex-auto rounded-full px-1 text-[13px] leading-5 font-medium whitespace-nowrap text-text-weak transition-colors duration-150 before:absolute before:inset-x-0 before:-inset-y-1 hover:text-text min-[360px]:min-w-11 min-[360px]:px-2 min-[360px]:text-[14px] lg:flex-none lg:px-3',
                            {
                                'bg-primary text-primary-foreground hover:text-primary-foreground':
                                    selected
                            }
                        )}
                    >
                        {t(`period.${period}.short`)}
                    </button>
                );
            })}
        </div>
    );
}
