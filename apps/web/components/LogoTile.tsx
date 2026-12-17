import { cn } from '@/lib/cn';

export function LogoTile({ symbol, className }: { symbol: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-[12px] leading-4 font-semibold text-text-weak',
                className
            )}
        >
            {symbol.slice(0, 2)}
        </span>
    );
}
