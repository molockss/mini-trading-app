import type { MarketStatus } from '@trading/core';
import { isolate, sessionTime } from '@trading/core';
import type { Locale, Translate } from '@trading/translations';

export function sessionClock(locale: Locale, at: string, now?: number): string {
    return isolate(sessionTime(at, locale, undefined, now));
}

export function nextSessionChange(
    market: MarketStatus,
    now: number,
    locale: Locale,
    t: Translate
): string {
    if (market.simulated) return t('market.simulatedShort');
    if (market.status === 'open') {
        return t('market.closesAt', { time: sessionClock(locale, market.closesAt) });
    }
    return t('market.opensAt', { time: sessionClock(locale, market.opensAt, now) });
}
