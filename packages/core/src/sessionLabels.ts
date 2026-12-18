import type { Locale, Translate } from '@trading/translations';
import { dateLocale } from '@trading/translations';
import type { MarketStatus } from './contracts';
import { marketCountdown } from './session';

const HOURS_PER_DAY = 24;

function calendarDay(time: number, timeZone?: string): string {
    return new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        ...(timeZone ? { timeZone } : {})
    }).format(new Date(time));
}

export function sessionTime(iso: string, locale: Locale, timeZone?: string, now?: number): string {
    const anotherDay =
        now !== undefined && calendarDay(Date.parse(iso), timeZone) !== calendarDay(now, timeZone);
    return new Intl.DateTimeFormat(dateLocale(locale), {
        ...(anotherDay ? { weekday: 'short' } : {}),
        hour: 'numeric',
        minute: '2-digit',
        ...(timeZone ? { timeZone } : {})
    }).format(new Date(iso));
}

export function formatClockTime(ms: number, locale: Locale): string {
    return sessionTime(new Date(ms).toISOString(), locale);
}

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

export function sessionCountdownLabel(
    market: MarketStatus,
    now: number,
    t: Translate
): string | undefined {
    const { until, hours, minutes } = marketCountdown(market, now);
    if (hours === 0 && minutes === 0) return undefined;
    return t(until === 'open' ? 'market.opensIn' : 'market.closesIn', {
        time: countdownTime(hours, minutes, t)
    });
}
