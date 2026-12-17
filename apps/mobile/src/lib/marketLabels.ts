import type { MarketStatus, Period } from '@trading/core';
import { marketCountdown } from '@trading/core';
import type { Locale, Translate } from '@trading/translations';
import { dateLocale } from '@trading/translations';

const CLOSING_SOON_MINUTES = 60;

const HOURS_PER_DAY = 24;

function countdownTime(hours: number, minutes: number, t: Translate): string {
    if (hours >= HOURS_PER_DAY) {
        return t('market.daysHours', {
            days: Math.floor(hours / HOURS_PER_DAY),
            hours: hours % HOURS_PER_DAY
        });
    }
    if (hours > 0) return t('market.hoursMinutes', { hours, minutes });
    return t('market.minutesOnly', { minutes });
}

export function marketCountdownLabel(
    market: MarketStatus,
    now: number,
    t: Translate
): string | undefined {
    const { until, hours, minutes } = marketCountdown(market, now);
    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes === 0) return undefined;
    if (until === 'close' && totalMinutes > CLOSING_SOON_MINUTES) return undefined;

    return t(until === 'open' ? 'market.opensIn' : 'market.closesIn', {
        time: countdownTime(hours, minutes, t)
    });
}

export function marketChipLabel(market: MarketStatus, now: number, t: Translate): string {
    const state = t(market.status === 'open' ? 'market.open' : 'market.closed');
    const countdown = marketCountdownLabel(market, now, t);
    return countdown ? `${state} · ${countdown}` : state;
}

export function sessionTime(iso: string, locale: Locale, timeZone?: string): string {
    return new Intl.DateTimeFormat(dateLocale(locale), {
        hour: 'numeric',
        minute: '2-digit',
        ...(timeZone ? { timeZone } : {})
    }).format(new Date(iso));
}

export function changePeriodLabel(period: Period, marketClosed: boolean, t: Translate): string {
    if (period !== '1D') return t(`period.${period}.change`);
    return t(marketClosed ? 'market.atClose' : 'portfolio.today');
}
