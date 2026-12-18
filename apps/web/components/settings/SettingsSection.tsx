'use client';

import type { ReactNode } from 'react';
import { useId } from 'react';
import { STOCK_LIST_CARD } from '../StockRow';

interface SettingsSectionProps {
    label: string;
    hint?: string;
    id?: string;
    children: ReactNode;
}

export function SettingsSection({ label, hint, id, children }: SettingsSectionProps) {
    const labelId = useId();

    return (
        <section
            id={id}
            tabIndex={id ? -1 : undefined}
            aria-labelledby={labelId}
            className="scroll-mt-20 outline-none"
        >
            <h2 id={labelId} className="mb-2 text-[14px] leading-5 font-medium text-text-weak">
                {label}
            </h2>
            {hint && <p className="mb-2 text-[14px] leading-5 text-text-weak">{hint}</p>}
            <div className={`${STOCK_LIST_CARD} divide-y divide-border overflow-hidden`}>
                {children}
            </div>
        </section>
    );
}
