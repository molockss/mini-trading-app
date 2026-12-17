'use client';

import type { ReactNode } from 'react';
import { useId } from 'react';
import { STOCK_LIST_CARD } from '../StockRow';

interface SettingsSectionProps {
    label: string;
    children: ReactNode;
}

export function SettingsSection({ label, children }: SettingsSectionProps) {
    const labelId = useId();

    return (
        <section aria-labelledby={labelId}>
            <h2 id={labelId} className="mb-2 text-[14px] leading-5 font-medium text-text-weak">
                {label}
            </h2>
            <div className={`${STOCK_LIST_CARD} divide-y divide-border overflow-hidden`}>
                {children}
            </div>
        </section>
    );
}
