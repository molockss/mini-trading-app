import { tileHue } from '@trading/tokens';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

export function LogoTile({ symbol, className }: { symbol: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            style={{ '--tile-hue': tileHue(symbol) } as CSSProperties}
            className={cn(
                'logo-tile flex size-10 shrink-0 items-center justify-center rounded-md font-display text-[12px] leading-4 font-semibold',
                className
            )}
        >
            {symbol.slice(0, 2)}
        </span>
    );
}
