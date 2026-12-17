'use client';

import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useDismiss } from '@/lib/useDismiss';

interface PopoverPanelProps {
    title: string;
    children: ReactNode;
    dismissLabel?: string | undefined;
    onDismiss: () => void;
    className?: string | undefined;
}

function PopoverPanel({ title, children, dismissLabel, onDismiss, className }: PopoverPanelProps) {
    const panel = useRef<HTMLDivElement>(null);
    const titleId = useId();

    useEffect(() => panel.current?.focus({ preventScroll: true }), []);

    return (
        <div
            ref={panel}
            role="dialog"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={cn(
                'absolute top-full z-20 mt-2 rounded-lg border border-border bg-surface-raised p-4 text-start text-[14px] leading-5 font-normal whitespace-normal text-text shadow-raised',
                className
            )}
        >
            <h2 id={titleId} className="font-medium">
                {title}
            </h2>
            {children}
            {dismissLabel && (
                <button
                    type="button"
                    onClick={onDismiss}
                    className="mt-2 -mb-2 flex min-h-11 items-center rounded-md font-medium text-primary"
                >
                    {dismissLabel}
                </button>
            )}
        </div>
    );
}

interface PopoverProps {
    label: ReactNode;
    title: string;
    children: ReactNode;
    dismissLabel?: string;
    className?: string | undefined;
    buttonClassName?: string;
    panelClassName?: string;
}

export function Popover({
    label,
    title,
    children,
    dismissLabel,
    className,
    buttonClassName,
    panelClassName
}: PopoverProps) {
    const [open, setOpen] = useState(false);
    const button = useRef<HTMLButtonElement>(null);
    const dismissable = useDismiss<HTMLDivElement>(open, () => setOpen(false));

    const close = () => {
        setOpen(false);
        button.current?.focus({ preventScroll: true });
    };
    const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && open) close();
    };

    return (
        <div {...dismissable} onKeyDown={closeOnEscape} className={className}>
            <button
                ref={button}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className={buttonClassName}
            >
                {label}
            </button>
            {open && (
                <PopoverPanel
                    title={title}
                    dismissLabel={dismissLabel}
                    onDismiss={close}
                    className={panelClassName}
                >
                    {children}
                </PopoverPanel>
            )}
        </div>
    );
}
