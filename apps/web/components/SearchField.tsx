'use client';

import { useTranslate } from '@trading/core/react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { SearchIcon } from './icons';

interface SearchFieldProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
    value: string;
    onChange: (value: string) => void;
}

export function SearchField({ value, onChange, className, ...input }: SearchFieldProps) {
    const t = useTranslate();

    return (
        <label
            className={cn(
                'flex h-11 items-center gap-2 rounded-md bg-surface-sunken px-3 text-text-weak focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
                className
            )}
        >
            <SearchIcon width={18} height={18} />
            <span className="sr-only">{t('list.search')}</span>
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={t('list.searchPlaceholder')}
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-[16px] leading-6 text-text outline-none placeholder:text-text-weak"
                {...input}
            />
        </label>
    );
}
