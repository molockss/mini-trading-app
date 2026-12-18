'use client';

import { sessionCountdownLabel } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { cn } from '@/lib/cn';
import { nextSessionChange, sessionClock } from '@/lib/sessionClock';
import { useCurrentMinute } from '@/lib/useCurrentMinute';
import { useMarketSession } from '@/lib/useMarketSession';
import { Popover } from './Popover';

export function MarketSession({ now }: { now?: () => number }) {
    const market = useMarketSession();
    const minute = useCurrentMinute(now);
    const locale = useLocale();
    const t = useTranslate();

    if (!market) return null;

    const open = market.status === 'open';
    const countdown = minute === undefined ? undefined : sessionCountdownLabel(market, minute, t);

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
                    {minute !== undefined && (
                        <span className="font-normal tabular-nums">
                            · {nextSessionChange(market, minute, locale, t)}
                        </span>
                    )}
                </>
            }
        >
            <p className="mt-1 text-text-weak">
                {t('market.hoursBody', {
                    open: sessionClock(locale, market.opensAt),
                    close: sessionClock(locale, market.closesAt)
                })}
            </p>
            {countdown && <p className="mt-2 text-text-weak tabular-nums">{countdown}</p>}
            {market.simulated && <p className="mt-2 text-text-weak">{t('market.simulatedOpen')}</p>}
        </Popover>
    );
}
