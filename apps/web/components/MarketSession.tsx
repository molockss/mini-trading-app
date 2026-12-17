'use client';

import type { MarketStatus } from '@trading/core';
import { marketCountdown } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { dateLocale } from '@trading/translations';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';
import { useMarketSession } from '@/lib/useMarketSession';
import { Popover } from './Popover';

const MINUTE_MS = 60_000;
const CLOCK_CHECK_MS = 1_000;
const CLOSING_SOON_MINUTES = 60;

function watchClock(onCheck: () => void) {
    const timer = setInterval(onCheck, CLOCK_CHECK_MS);
    return () => clearInterval(timer);
}

function SessionCountdown({ market, now }: { market: MarketStatus; now: () => number }) {
    const currentMinute = () => Math.floor(now() / MINUTE_MS);
    const minute = useSyncExternalStore(watchClock, currentMinute, currentMinute);
    const { until, hours, minutes } = marketCountdown(market, minute * MINUTE_MS);
    const remaining = hours * 60 + minutes;
    const t = useTranslate();

    if (remaining === 0) return null;
    if (until === 'close' && remaining > CLOSING_SOON_MINUTES) return null;

    const time =
        hours > 0
            ? t('market.hoursMinutes', { hours, minutes })
            : t('market.minutesOnly', { minutes });

    return (
        <span suppressHydrationWarning className="font-normal tabular-nums">
            · {t(until === 'open' ? 'market.opensIn' : 'market.closesIn', { time })}
        </span>
    );
}

function SessionHours({ market }: { market: MarketStatus }) {
    const clock = new Intl.DateTimeFormat(dateLocale(useLocale()), {
        hour: 'numeric',
        minute: '2-digit'
    });
    const t = useTranslate();

    return (
        <>
            <p className="mt-1 text-text-weak">
                {t('market.hoursBody', {
                    open: clock.format(new Date(market.opensAt)),
                    close: clock.format(new Date(market.closesAt))
                })}
            </p>
            {market.simulated && <p className="mt-2 text-text-weak">{t('market.simulatedOpen')}</p>}
        </>
    );
}

export function MarketSession({ now = Date.now }: { now?: () => number }) {
    const market = useMarketSession();
    const t = useTranslate();

    if (!market) return null;

    const open = market.status === 'open';

    return (
        <Popover
            title={t('market.hoursTitle')}
            className="sm:relative"
            buttonClassName="relative inline-flex h-7 items-center gap-2 rounded-full bg-surface-sunken px-2.5 text-[14px] leading-5 font-medium whitespace-nowrap text-text-weak after:absolute after:inset-x-0 after:-inset-y-2 hover:text-text"
            panelClassName="inset-x-0 sm:inset-x-auto sm:start-0 sm:w-72"
            label={
                <>
                    <span
                        aria-hidden="true"
                        className={cn('size-2 shrink-0 rounded-full', {
                            'bg-live': open,
                            'bg-stale': !open
                        })}
                    />
                    {t(open ? 'market.open' : 'market.closed')}
                    <SessionCountdown market={market} now={now} />
                </>
            }
        >
            <SessionHours market={market} />
        </Popover>
    );
}
