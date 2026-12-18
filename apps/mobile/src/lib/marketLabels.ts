import type { MarketStatus, Period } from '@trading/core';
import { marketCountdown, sessionCountdownLabel, sessionTime } from '@trading/core';
import type { Locale, Translate } from '@trading/translations';

const CLOSING_SOON_MINUTES = 60;

export function marketCountdownLabel(
    market: MarketStatus,
    now: number,
    t: Translate
): string | undefined {
    const { until, hours, minutes } = marketCountdown(market, now);
    if (until === 'close' && hours * 60 + minutes > CLOSING_SOON_MINUTES) return undefined;
    return sessionCountdownLabel(market, now, t);
}

function marketState(market: MarketStatus, t: Translate): string {
    return t(market.status === 'open' ? 'market.open' : 'market.closed');
}

export function marketCountdownLine(market: MarketStatus, now: number, t: Translate): string {
    const countdown = marketCountdownLabel(market, now, t);
    return countdown ? `${marketState(market, t)} · ${countdown}` : marketState(market, t);
}

export function marketChipLabel(
    market: MarketStatus,
    now: number,
    locale: Locale,
    t: Translate,
    timeZone?: string
): string {
    const isOpen = market.status === 'open';
    const next = isOpen ? market.closesAt : market.opensAt;
    if (Date.parse(next) <= now) return marketState(market, t);
    const time = sessionTime(next, locale, timeZone, now);
    return `${marketState(market, t)} · ${t(isOpen ? 'market.closesAt' : 'market.opensAt', { time })}`;
}

export function changePeriodLabel(period: Period, marketClosed: boolean, t: Translate): string {
    if (period !== '1D') return t(`period.${period}.change`);
    return t(marketClosed ? 'market.atClose' : 'portfolio.today');
}
