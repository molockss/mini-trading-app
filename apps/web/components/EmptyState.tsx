import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

const ACTION =
    'mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-[14px] leading-5 font-medium text-primary-foreground';

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    actionLabel: string;
    action: Route | (() => void);
}

export function EmptyState({ icon, title, description, actionLabel, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            {icon && (
                <span className="mb-2 flex size-10 items-center justify-center rounded-md bg-surface-sunken text-text-weak">
                    {icon}
                </span>
            )}
            <h2 className="text-[20px] leading-7 font-semibold [overflow-wrap:anywhere]">
                {title}
            </h2>
            <p className="text-text-weak">{description}</p>
            {typeof action === 'string' ? (
                <Link href={action} className={ACTION}>
                    {actionLabel}
                </Link>
            ) : (
                <button type="button" onClick={action} className={ACTION}>
                    {actionLabel}
                </button>
            )}
        </div>
    );
}
