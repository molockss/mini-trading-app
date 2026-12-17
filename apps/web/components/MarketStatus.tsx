'use client';

import { useTranslate } from '@trading/core/react';
import { ConnectionStatus } from './ConnectionStatus';

export function MarketStatus() {
    const t = useTranslate();

    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-full bg-surface-sunken px-2.5 text-[14px] leading-5 font-medium text-text-weak">
                {t('status.simulated')}
            </span>
            <ConnectionStatus />
        </div>
    );
}
