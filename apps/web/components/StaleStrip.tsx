'use client';

import { useTranslate } from '@trading/core/react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { useStaleNotice } from '@/lib/useStaleNotice';
import { CheckIcon, ClockIcon } from './icons';

const BACK_LIVE_MS = 1000;

export function StaleStrip() {
    const notice = useStaleNotice();
    const t = useTranslate();
    const [phase, setPhase] = useState<'live' | 'stale' | 'back'>('live');

    if (notice && phase !== 'stale') setPhase('stale');
    if (!notice && phase === 'stale') setPhase('back');

    useEffect(() => {
        if (phase !== 'back') return;
        const timer = setTimeout(() => setPhase('live'), BACK_LIVE_MS);
        return () => clearTimeout(timer);
    }, [phase]);

    return (
        <div
            data-full-bleed
            role="status"
            className={cn({
                'bg-warning-subtle text-warning': notice,
                'bg-positive-subtle text-positive': !notice && phase === 'back'
            })}
        >
            {notice && (
                <div className="mx-auto flex w-full max-w-[1280px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-8 2xl:max-w-[1440px]">
                    <ClockIcon width={20} height={20} className="shrink-0" />
                    <p className="text-[14px] leading-5">
                        <strong className="block font-semibold">
                            {notice.time
                                ? t('connection.pausedAt', { time: notice.time })
                                : t('connection.notLive')}
                        </strong>
                        {notice.reason}
                    </p>
                </div>
            )}
            {!notice && phase === 'back' && (
                <div className="mx-auto flex w-full max-w-[1280px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-8 2xl:max-w-[1440px]">
                    <CheckIcon width={20} height={20} className="shrink-0" />
                    <p className="text-[14px] leading-5 font-semibold">
                        {t('connection.backLive')}
                    </p>
                </div>
            )}
        </div>
    );
}
