'use client';

import type { Period } from '@trading/core';
import { PERIODS } from '@trading/core';
import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import { cn } from '@/lib/cn';
import { PERIOD_LABELS } from '@/lib/periods';

interface PeriodSelectorProps {
    value: Period;
    onChange: (period: Period) => void;
    className?: string;
}

export function PeriodSelector({ value, onChange, className }: PeriodSelectorProps) {
    const group = useRef<HTMLDivElement>(null);

    const onKeyDown = (event: KeyboardEvent) => {
        const offset = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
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
            aria-label="Chart period"
            onKeyDown={onKeyDown}
            className={cn('grid auto-cols-fr grid-flow-col gap-1 lg:auto-cols-max', className)}
        >
            {PERIODS.map((period) => {
                const selected = period === value;
                return (
                    <button
                        key={period}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={PERIOD_LABELS[period].change}
                        data-period={period}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(period)}
                        className={cn(
                            'h-9 min-w-11 rounded-full px-3 text-[14px] leading-5 font-medium text-text-weak transition-colors duration-150 hover:text-text',
                            { 'bg-surface-sunken text-text': selected }
                        )}
                    >
                        {PERIOD_LABELS[period].short}
                    </button>
                );
            })}
        </div>
    );
}
