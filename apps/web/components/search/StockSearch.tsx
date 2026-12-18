'use client';

import { formatCount } from '@trading/core';
import {
    useRecentSearches,
    useStocksBySymbol,
    useStockSearch,
    useTranslate
} from '@trading/core/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { KeyboardEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { keepInView } from '@/lib/keepInView';
import { listHref, stockHref } from '@/lib/listPreset';
import { useActiveOption } from '@/lib/useActiveOption';
import { useDismiss } from '@/lib/useDismiss';
import { SearchField } from '../SearchField';
import { SearchOption } from './SearchOption';
import { SearchStatus } from './SearchStatus';

export function StockSearch({ className }: { className?: string }) {
    const t = useTranslate();
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const listboxId = useId();
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const typed = text.trim();
    const search = useStockSearch(text);
    const recent = useRecentSearches();
    const recentStocks = useStocksBySymbol(recent.symbols).stocks;
    const options = typed ? search.results : recentStocks;
    const active = useActiveOption(options.length, typed);
    const dismissable = useDismiss<HTMLDivElement>(open, () => setOpen(false));
    const expanded = open && (typed !== '' || options.length > 0);
    const optionId = (index: number) => `${listboxId}-${index}`;
    const updating = typed !== '' && !search.settled && !search.failed;
    const activeStock = expanded ? options[active.index] : undefined;

    useEffect(() => {
        const option = panel.current?.querySelector<HTMLElement>('[aria-selected="true"]');
        if (panel.current && option) keepInView(panel.current, option);
    }, [active.index]);

    const remember = (symbol: string) => void recent.add(symbol);
    const showAllHref = listHref({ q: typed });

    const change = (next: string) => {
        setText(next);
        setOpen(true);
    };
    const suggest = (name: string) => {
        change(name);
        input.current?.focus({ preventScroll: true });
    };
    const clearRecent = () => {
        void recent.clear();
        input.current?.focus({ preventScroll: true });
    };
    const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !expanded) return;
        event.preventDefault();
        setOpen(false);
        input.current?.focus({ preventScroll: true });
    };
    const navigate = (event: KeyboardEvent) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            active.move(event.key === 'ArrowDown' ? 1 : -1);
        }
        if (event.key !== 'Enter') return;
        if (activeStock) {
            remember(activeStock.symbol);
            router.push(stockHref(activeStock.symbol));
        } else if (typed) router.push(showAllHref);
    };

    return (
        <div {...dismissable} onKeyDown={closeOnEscape} className={cn('relative', className)}>
            <SearchField
                ref={input}
                value={text}
                onChange={change}
                onFocus={() => setOpen(true)}
                onKeyDown={navigate}
                role="combobox"
                aria-expanded={expanded}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={activeStock ? optionId(active.index) : undefined}
            />
            {expanded && (
                <div
                    ref={panel}
                    className="absolute inset-x-0 top-full z-20 mt-2 max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface-raised shadow-raised"
                >
                    {!typed && (
                        <div className="flex items-center justify-between ps-4 pe-1">
                            <h2 className="text-[12px] leading-4 font-medium text-text-weak">
                                {t('discover.recent')}
                            </h2>
                            <button
                                type="button"
                                onClick={clearRecent}
                                className="min-h-11 rounded-md px-3 text-[14px] leading-5 font-medium text-primary"
                            >
                                {t('discover.clearRecent')}
                            </button>
                        </div>
                    )}
                    {typed && (
                        <SearchStatus
                            query={typed}
                            pending={search.pending}
                            failed={search.failed}
                            empty={search.settled && options.length === 0}
                            suggestion={search.suggestion}
                            onRetry={search.retry}
                            onSuggest={suggest}
                        />
                    )}
                    <div
                        id={listboxId}
                        role="listbox"
                        aria-label={t(typed ? 'list.search' : 'discover.recent')}
                        aria-busy={updating}
                        className={cn('transition-opacity duration-150', {
                            'opacity-50': updating
                        })}
                    >
                        {!search.failed &&
                            options.map((stock, index) => (
                                <SearchOption
                                    key={stock.symbol}
                                    id={optionId(index)}
                                    stock={stock}
                                    selected={index === active.index}
                                    onOpen={remember}
                                />
                            ))}
                    </div>
                    {typed && search.settled && search.total > options.length && (
                        <Link
                            href={showAllHref}
                            className="flex min-h-11 items-center justify-center border-t border-border px-4 text-[14px] leading-5 font-medium text-primary -outline-offset-2"
                        >
                            {t('discover.showAllResults', { count: formatCount(search.total) })}
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}
