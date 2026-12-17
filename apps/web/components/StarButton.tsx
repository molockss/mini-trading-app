'use client';

import { useIsWatched, useToggleWatched } from '@trading/core/react';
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

    const run = () => {
        toggle(symbol)
            .then((nowWatched) =>
                showToast(nowWatched ? 'Added to watchlist' : 'Removed from watchlist', {
                    label: 'Undo',
                    run: () =>
                        void toggle(symbol).catch(() => showToast('Could not update watchlist'))
                })
            )
            .catch(() => showToast('Could not update watchlist'));
    };

    return (
        <button
            type="button"
            aria-pressed={watched}
            aria-label={watched ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`}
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
