'use client';

import { useIsWatched, useToggleWatched, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { showToast } from '@/lib/toast';
import { StarIcon } from './icons';

export function StarButton({
    symbol,
    name,
    className
}: {
    symbol: string;
    name: string;
    className?: string;
}) {
    const watched = useIsWatched(symbol);
    const toggle = useToggleWatched();
    const t = useTranslate();

    const run = () => {
        toggle(symbol)
            .then((nowWatched) =>
                showToast(t(nowWatched ? 'watchlist.added' : 'watchlist.removed'), {
                    label: t('watchlist.undo'),
                    run: () => void toggle(symbol).catch(() => showToast(t('watchlist.failed')))
                })
            )
            .catch(() => showToast(t('watchlist.failed')));
    };

    return (
        <button
            type="button"
            aria-pressed={watched}
            aria-label={t(watched ? 'watchlist.remove' : 'watchlist.add', { name })}
            onClick={run}
            className={cn(
                'relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full text-text-weak transition-transform duration-150 hover:text-text active:scale-90',
                { 'text-star-active hover:text-star-active': watched },
                className
            )}
        >
            <StarIcon filled={watched} />
        </button>
    );
}
