'use client';

import { formatPrice } from '@trading/core';
import { useConnectionStatus } from '@trading/core/react';
import { useState } from 'react';
import { cn } from '@/lib/cn';

interface PriceTextProps {
    price: number;
    className?: string;
}

export function PriceText({ price, className }: PriceTextProps) {
    const status = useConnectionStatus();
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
                    'animate-flash-up': seen.direction === 'up',
                    'animate-flash-down': seen.direction === 'down',
                    'text-text-weak': status === 'reconnecting'
                },
                className
            )}
        >
            {formatPrice(price)}
        </span>
    );
}
