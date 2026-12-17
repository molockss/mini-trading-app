import type { ReactNode } from 'react';

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    actionLabel: string;
    onAction: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
            {icon && (
                <span className="mb-2 flex size-10 items-center justify-center rounded-md bg-surface-sunken text-text-weak">
                    {icon}
                </span>
            )}
            <h2 className="text-[20px] leading-7 font-semibold">{title}</h2>
            <p className="text-text-weak">{description}</p>
            <button
                type="button"
                onClick={onAction}
                className="mt-4 min-h-11 rounded-full bg-primary px-5 text-[14px] leading-5 font-medium text-primary-foreground"
            >
                {actionLabel}
            </button>
        </div>
    );
}
