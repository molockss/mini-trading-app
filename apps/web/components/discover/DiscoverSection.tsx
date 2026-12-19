import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useId } from 'react';
import { cn } from '@/lib/cn';
import { ChevronIcon } from '../icons';

interface DiscoverSectionProps {
    title: string;
    href?: Route;
    linkLabel?: string;
    controls?: ReactNode;
    children: ReactNode;
    className?: string | undefined;
}

export function DiscoverSection({
    title,
    href,
    linkLabel,
    controls,
    children,
    className
}: DiscoverSectionProps) {
    const titleId = useId();

    return (
        <section aria-labelledby={titleId} className={cn('min-w-0', className)}>
            <div
                className={cn('mb-2 flex items-center justify-between gap-x-4 gap-y-1', {
                    'flex-wrap': !linkLabel
                })}
            >
                <h2 id={titleId} className="font-display text-[18px] leading-7 font-semibold">
                    {href && !linkLabel ? (
                        <Link
                            href={href}
                            className="inline-flex min-h-11 items-center gap-1 rounded-md hover:text-primary"
                        >
                            {title}
                            <ChevronIcon
                                direction="forward"
                                width={18}
                                height={18}
                                className="text-text-weak rtl:rotate-180"
                            />
                        </Link>
                    ) : (
                        <span className="flex min-h-11 items-center">{title}</span>
                    )}
                </h2>
                {href && linkLabel && (
                    <Link
                        href={href}
                        aria-describedby={titleId}
                        className="inline-flex min-h-11 shrink-0 items-center rounded-md text-[14px] leading-5 font-medium text-primary hover:underline"
                    >
                        {linkLabel}
                    </Link>
                )}
                {controls}
            </div>
            {children}
        </section>
    );
}
