'use client';

import { useId } from 'react';
import { cn } from '@/lib/cn';
import { CheckIcon } from '../icons';

interface SettingsRowProps {
    label: string;
    hint?: string;
    lang?: string;
    selected?: boolean;
    toggled?: boolean;
    action?: boolean;
    submit?: boolean;
    disabled?: boolean;
    onPress?: () => void;
    onToggle?: (next: boolean) => void;
}

export function SettingsRow({
    label,
    hint,
    lang,
    selected,
    toggled,
    action,
    submit,
    disabled,
    onPress,
    onToggle
}: SettingsRowProps) {
    const hintId = useId();
    const isSwitch = onToggle !== undefined;
    const on = toggled === true;

    return (
        <button
            type={submit ? 'submit' : 'button'}
            role={isSwitch ? 'switch' : undefined}
            aria-checked={isSwitch ? on : undefined}
            aria-pressed={selected === undefined ? undefined : selected}
            aria-label={hint ? label : undefined}
            aria-describedby={hint ? hintId : undefined}
            disabled={disabled}
            onClick={isSwitch ? () => onToggle(!on) : onPress}
            className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start -outline-offset-2 hover:bg-surface-sunken disabled:opacity-50 disabled:hover:bg-transparent"
        >
            <span className="min-w-0 flex-1">
                <span lang={lang} className={cn('block', { 'font-medium text-primary': action })}>
                    {label}
                </span>
                {hint && (
                    <span id={hintId} className="block text-[14px] leading-5 text-text-weak">
                        {hint}
                    </span>
                )}
            </span>
            {selected && <CheckIcon className="shrink-0 text-primary" />}
            {isSwitch && (
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex h-7 w-12 shrink-0 items-center rounded-full bg-text-disabled p-0.5 transition-colors',
                        { 'bg-primary': on }
                    )}
                >
                    <span
                        className={cn('size-6 rounded-full bg-surface transition-transform', {
                            'translate-x-5 rtl:-translate-x-5': on
                        })}
                    />
                </span>
            )}
        </button>
    );
}
