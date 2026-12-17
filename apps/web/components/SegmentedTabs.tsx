'use client';

import { cn } from '@/lib/cn';

interface SegmentedTabsProps<Value extends string> {
    label: string;
    value: Value;
    options: ReadonlyArray<{ value: Value; label: string; count?: number }>;
    onChange: (value: Value) => void;
    className?: string;
}

export function SegmentedTabs<Value extends string>({
    label,
    value,
    options,
    onChange,
    className
}: SegmentedTabsProps<Value>) {
    return (
        <div
            role="group"
            aria-label={label}
            className={cn(
                'grid h-10 auto-cols-fr grid-flow-col rounded-md bg-surface-sunken p-1',
                className
            )}
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'relative flex items-center justify-center gap-1.5 rounded-sm px-3 text-[14px] leading-5 font-medium whitespace-nowrap text-text-weak after:absolute after:inset-x-0 after:-inset-y-1.5 hover:text-text',
                            { 'bg-surface text-text shadow-raised': selected }
                        )}
                    >
                        {option.label}
                        {option.count ? (
                            <span className="font-normal text-text-weak tabular-nums">
                                {option.count}
                            </span>
                        ) : null}
                    </button>
                );
            })}
        </div>
    );
}
