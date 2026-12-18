'use client';

import { formatPrice } from '@trading/core';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { useStale } from '@/lib/useStaleNotice';

interface PriceTextProps {
    price: number;
    className?: string;
}

export function PriceText({ price, className }: PriceTextProps) {
    const stale = useStale();
    const [seen, setSeen] = useState<{
        price: number;
        direction: 'up' | 'down' | null;
        tick: number;
    }>({
        price,
        direction: null,
        tick: 0
    });

    if (seen.price !== price) {
        setSeen({ price, direction: price > seen.price ? 'up' : 'down', tick: seen.tick + 1 });
    }

    return (
        <span
            key={seen.tick}
            dir="ltr"
            className={cn(
                '-mx-1 rounded-sm px-1 tabular-nums',
                {
                    'animate-flash-up': !stale && seen.direction === 'up',
                    'animate-flash-down': !stale && seen.direction === 'down',
                    'text-stale': stale
                },
                className
            )}
        >
            {formatPrice(price)}
        </span>
    );
}
